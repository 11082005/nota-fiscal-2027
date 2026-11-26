import { describe, expect, it } from "vitest";
import { calcularTributos, validarCnpj, validarCpf, RETENCOES_ZERADAS, ALIQUOTAS_REFERENCIA_2027 } from "@/lib/tax";
import { MockProvider } from "@/lib/providers/mock";
import { gerarXmlDps, idDps } from "@/lib/xml";
import type { DadosEmissao, Empresa } from "@/lib/types";

const empresa: Empresa = {
  cnpj: "11.222.333/0001-81", razaoSocial: "Condomínio Teste", codigoMunicipioIBGE: "3550308", municipio: "São Paulo", uf: "SP",
  regime: "condominio", optanteRegimeRegularIbsCbs: true, aliquotaIssPadrao: 5, serieDps: "1", proximoNumeroDps: 1,
};
const dados: DadosEmissao = {
  tomador: { id: "1", documento: "529.982.247-25", nome: "Fulano" },
  servico: { codigoTributacaoNacional: "071001", descricao: "Taxa de serviço", valor: 1000, desconto: 0 },
  competencia: "2027-03-01", aliquotaIss: 5, retencoes: { ...RETENCOES_ZERADAS, ir: 1.5, pis: 0.65, cofins: 3 },
  aliquotasIbsCbs: ALIQUOTAS_REFERENCIA_2027, cClassTrib: "000001",
};

describe("validações", () => {
  it("CNPJ e CPF", () => {
    expect(validarCnpj("11.222.333/0001-81")).toBe(true);
    expect(validarCnpj("11.222.333/0001-82")).toBe(false);
    expect(validarCpf("529.982.247-25")).toBe(true);
    expect(validarCpf("111.111.111-11")).toBe(false);
  });
});

describe("cálculo 2027", () => {
  it("calcula ISS, IBS/CBS e zera PIS/COFINS", () => {
    const c = calcularTributos(dados, empresa);
    expect(c.iss).toBe(50);
    expect(c.retencoesFederais.pis).toBe(0);
    expect(c.retencoesFederais.cofins).toBe(0);
    expect(c.retencoesFederais.ir).toBe(15);
    expect(c.ibsCbs.base).toBe(950);
    expect(c.ibsCbs.cbs).toBe(83.6);
    expect(c.ibsCbs.ibsTotal).toBe(0.96);
    expect(c.ibsCbs.informativo).toBe(false);
    expect(c.valorLiquido).toBe(985);
  });
  it("IBS/CBS informativo no Simples sem opção", () => {
    const c = calcularTributos(dados, { regime: "simples_nacional", optanteRegimeRegularIbsCbs: false });
    expect(c.ibsCbs.informativo).toBe(true);
  });
  it("mantém PIS/COFINS em 2026", () => {
    const c = calcularTributos({ ...dados, competencia: "2026-12-01" }, empresa);
    expect(c.retencoesFederais.pis).toBe(6.5);
  });
});

describe("DPS e provedor mock", () => {
  it("gera id DPS com 45 posições e XML com IBSCBS", () => {
    expect(idDps(empresa, 1)).toHaveLength(45);
    const xml = gerarXmlDps(empresa, dados, calcularTributos(dados, empresa), 1, "homologacao");
    expect(xml).toContain("<IBSCBS>");
    expect(xml).toContain("<tpAmb>2</tpAmb>");
  });
  it("autoriza com chave de 50 dígitos e rejeita CNPJ inválido", async () => {
    const p = new MockProvider();
    const calculo = calcularTributos(dados, empresa);
    const xmlDps = gerarXmlDps(empresa, dados, calculo, 1, "homologacao");
    const ok = await p.emitirNfse({ emitente: empresa, dados, calculo, numeroDps: 1, xmlDps });
    expect(ok.status).toBe("autorizada");
    expect(ok.chaveAcesso).toMatch(/^\d{50}$/);
    const bad = await p.emitirNfse({ emitente: { ...empresa, cnpj: "123" }, dados, calculo, numeroDps: 1, xmlDps });
    expect(bad.status).toBe("rejeitada");
  });
});
