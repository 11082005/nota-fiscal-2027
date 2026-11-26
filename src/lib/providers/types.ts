import type { CalculoTributos, DadosEmissao, Empresa, StatusNota } from "../types";

export type Ambiente = "homologacao" | "producao";

export interface EmissaoRequest {
  emitente: Empresa;
  dados: DadosEmissao;
  calculo: CalculoTributos;
  numeroDps: number;
  xmlDps: string;
}

export interface EmissaoResponse {
  status: StatusNota;
  numeroNfse?: string;
  chaveAcesso?: string;
  protocolo?: string;
  mensagem?: string;
}

export interface CancelamentoRequest {
  chaveAcesso: string;
  cnpjEmitente: string;
  motivo: string;
}

/**
 * Contrato único para qualquer integração fiscal.
 * Implementações: mock (homologação simulada), nacional (API do Emissor Nacional / ADN,
 * requer certificado A1 e mTLS) e intermediários (Focus NFe, NFe.io, PlugNotas).
 */
export interface FiscalProvider {
  readonly nome: string;
  readonly ambiente: Ambiente;
  emitirNfse(req: EmissaoRequest): Promise<EmissaoResponse>;
  consultarNfse(chaveAcesso: string): Promise<EmissaoResponse>;
  cancelarNfse(req: CancelamentoRequest): Promise<EmissaoResponse>;
}
