import { createHash } from "node:crypto";
import { apenasDigitos, validarCnpj, validarDocumento } from "../tax";
import type { Ambiente, CancelamentoRequest, EmissaoRequest, EmissaoResponse, FiscalProvider } from "./types";

/** Simula o ambiente de homologação: valida regras básicas e devolve chave de 50 dígitos. */
export class MockProvider implements FiscalProvider {
  readonly nome = "mock";
  constructor(readonly ambiente: Ambiente = "homologacao") {}

  async emitirNfse(req: EmissaoRequest): Promise<EmissaoResponse> {
    const erros: string[] = [];
    if (!validarCnpj(req.emitente.cnpj)) erros.push("E0001: CNPJ do prestador inválido");
    if (!validarDocumento(req.dados.tomador.documento)) erros.push("E0002: CPF/CNPJ do tomador inválido");
    if (!/^\d{7}$/.test(req.emitente.codigoMunicipioIBGE)) erros.push("E0003: código IBGE do município deve ter 7 dígitos");
    if (!/^\d{6}$/.test(apenasDigitos(req.dados.servico.codigoTributacaoNacional)))
      erros.push("E0004: código de tributação nacional (cTribNac) deve ter 6 dígitos");
    if (req.calculo.baseCalculo <= 0) erros.push("E0005: valor do serviço deve ser maior que zero");
    if (!req.dados.servico.descricao.trim()) erros.push("E0006: descrição do serviço obrigatória");
    if (!/^\d{6}$/.test(req.dados.cClassTrib)) erros.push("E0007: cClassTrib (IBS/CBS) deve ter 6 dígitos");
    if (erros.length) return { status: "rejeitada", mensagem: erros.join("; ") };

    const chaveAcesso = this.gerarChave(req);
    return {
      status: "autorizada",
      chaveAcesso,
      numeroNfse: String(req.numeroDps),
      protocolo: `HOM${Date.now()}`,
      mensagem: "NFS-e autorizada em ambiente de homologação simulado (sem valor fiscal).",
    };
  }

  async consultarNfse(chaveAcesso: string): Promise<EmissaoResponse> {
    return { status: "autorizada", chaveAcesso };
  }

  async cancelarNfse(req: CancelamentoRequest): Promise<EmissaoResponse> {
    if (!req.motivo || req.motivo.trim().length < 15)
      return { status: "autorizada", chaveAcesso: req.chaveAcesso, mensagem: "E0101: motivo do cancelamento deve ter ao menos 15 caracteres" };
    return { status: "cancelada", chaveAcesso: req.chaveAcesso, mensagem: "Evento de cancelamento registrado (homologação)." };
  }

  private gerarChave(req: EmissaoRequest): string {
    // Chave de 50 posições: cMun(7) + amb(1) + tpInsc(1) + CNPJ(14) + nNFSe(13) + AAMM(4) + cód(9) + DV(1)
    const agora = new Date();
    const aamm = `${String(agora.getFullYear()).slice(2)}${String(agora.getMonth() + 1).padStart(2, "0")}`;
    const hash = createHash("sha1").update(req.xmlDps + agora.toISOString()).digest("hex");
    const cod = String(parseInt(hash.slice(0, 8), 16) % 1e9).padStart(9, "0");
    const base =
      req.emitente.codigoMunicipioIBGE +
      (this.ambiente === "producao" ? "1" : "2") +
      "2" +
      apenasDigitos(req.emitente.cnpj).padStart(14, "0") +
      String(req.numeroDps).padStart(13, "0") +
      aamm +
      cod;
    return base + mod11(base);
  }
}

function mod11(s: string): string {
  let soma = 0;
  let peso = 2;
  for (let i = s.length - 1; i >= 0; i--) {
    soma += Number(s[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const r = soma % 11;
  return String(r < 2 ? 0 : 11 - r);
}
