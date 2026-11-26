import type { AliquotasIbsCbs, CalculoTributos, DadosEmissao, Empresa, Retencoes } from "./types";

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Alíquotas de referência estimadas para 2027 (LC 214/2025, transição):
 * - CBS em alíquota cheia (valor de referência ainda será fixado pelo Senado; estimativa ~8,8%)
 * - IBS em fase de teste: 0,05% estadual + 0,05% municipal (2027–2028)
 * - PIS/COFINS extintos a partir de 2027
 * Todas são editáveis na emissão: confirme as alíquotas vigentes antes de produção.
 */
export const ALIQUOTAS_REFERENCIA_2027: AliquotasIbsCbs = { cbs: 8.8, ibsUf: 0.05, ibsMun: 0.05 };
/** Ano-teste 2026: CBS 0,9% e IBS 0,1% (compensáveis com PIS/COFINS) */
export const ALIQUOTAS_TESTE_2026: AliquotasIbsCbs = { cbs: 0.9, ibsUf: 0.1, ibsMun: 0 };

export function aliquotasPorAno(ano: number): AliquotasIbsCbs {
  if (ano <= 2026) return ALIQUOTAS_TESTE_2026;
  return ALIQUOTAS_REFERENCIA_2027;
}

export const RETENCOES_ZERADAS: Retencoes = { issRetido: false, ir: 0, pis: 0, cofins: 0, csll: 0, inss: 0 };

export function ibsCbsInformativo(empresa: Pick<Empresa, "regime" | "optanteRegimeRegularIbsCbs">): boolean {
  const simplificado = empresa.regime === "simples_nacional" || empresa.regime === "mei" || empresa.regime === "condominio";
  return simplificado && !empresa.optanteRegimeRegularIbsCbs;
}

export function calcularTributos(
  dados: Pick<DadosEmissao, "servico" | "aliquotaIss" | "retencoes" | "aliquotasIbsCbs" | "competencia">,
  empresa: Pick<Empresa, "regime" | "optanteRegimeRegularIbsCbs">,
): CalculoTributos {
  const valor = Math.max(0, dados.servico.valor || 0);
  const desconto = Math.min(valor, Math.max(0, dados.servico.desconto || 0));
  const base = round2(valor - desconto);
  const iss = round2((base * (dados.aliquotaIss || 0)) / 100);

  const ano = Number(dados.competencia?.slice(0, 4)) || new Date().getFullYear();
  const r = dados.retencoes;
  // A partir de 2027 PIS/COFINS deixam de existir: zera retenções desses tributos.
  const pisCofinsExtintos = ano >= 2027;
  const pct = (p: number) => round2((base * (p || 0)) / 100);
  const ret = {
    ir: pct(r.ir),
    pis: pisCofinsExtintos ? 0 : pct(r.pis),
    cofins: pisCofinsExtintos ? 0 : pct(r.cofins),
    csll: pct(r.csll),
    inss: pct(r.inss),
    total: 0,
  };
  ret.total = round2(ret.ir + ret.pis + ret.cofins + ret.csll + ret.inss);

  // Base do IBS/CBS: valor da operação excluído o próprio IBS/CBS, ISS e PIS/COFINS (LC 214, art. 12 §2º).
  // Durante a transição o ISS ainda existe e é excluído da base.
  const baseIbsCbs = round2(Math.max(0, base - iss));
  const a = dados.aliquotasIbsCbs;
  const cbs = round2((baseIbsCbs * a.cbs) / 100);
  const ibsUf = round2((baseIbsCbs * a.ibsUf) / 100);
  const ibsMun = round2((baseIbsCbs * a.ibsMun) / 100);
  const ibsTotal = round2(ibsUf + ibsMun);

  const valorLiquido = round2(base - ret.total - (r.issRetido ? iss : 0));

  return {
    valorServico: round2(valor),
    desconto: round2(desconto),
    baseCalculo: base,
    iss,
    issRetido: r.issRetido,
    retencoesFederais: ret,
    ibsCbs: {
      base: baseIbsCbs,
      cbs,
      ibsUf,
      ibsMun,
      ibsTotal,
      total: round2(cbs + ibsTotal),
      informativo: ibsCbsInformativo(empresa),
    },
    valorLiquido,
  };
}

export function apenasDigitos(s: string) {
  return (s || "").replace(/\D/g, "");
}

export function validarCnpj(cnpj: string): boolean {
  const c = apenasDigitos(cnpj);
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const calc = (len: number) => {
    const pesos = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((acc, p, i) => acc + Number(c[i]) * p, 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return calc(12) === Number(c[12]) && calc(13) === Number(c[13]);
}

export function validarCpf(cpf: string): boolean {
  const c = apenasDigitos(cpf);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const dv = (len: number) => {
    let soma = 0;
    for (let i = 0; i < len; i++) soma += Number(c[i]) * (len + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]);
}

export function validarDocumento(doc: string): boolean {
  const d = apenasDigitos(doc);
  return d.length === 11 ? validarCpf(d) : validarCnpj(d);
}

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
