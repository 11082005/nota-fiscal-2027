import type { Ambiente, CancelamentoRequest, EmissaoRequest, EmissaoResponse, FiscalProvider } from "./types";

/**
 * Integração direta com a API do Sistema Nacional NFS-e (Sefin Nacional / ADN).
 * Requisitos para ativar:
 *  - Certificado digital ICP-Brasil A1 (e-CNPJ) para mTLS e assinatura XMLDSig da DPS
 *  - Município do emitente conveniado ao padrão nacional
 *  - URLs: homologação https://sefin.producaorestrita.nfse.gov.br/SefinNacional
 *          produção     https://sefin.nfse.gov.br/SefinNacional
 * Fluxo: assinar DPS → gzip → base64 → POST /nfse { dpsXmlGZipB64 } → retorno com chaveAcesso.
 */
export class NacionalProvider implements FiscalProvider {
  readonly nome = "nacional";
  constructor(readonly ambiente: Ambiente) {}

  private naoConfigurado(): EmissaoResponse {
    return {
      status: "rejeitada",
      mensagem: "Provedor nacional ainda não configurado: é necessário certificado A1 (NACIONAL_CERT_A1_BASE64).",
    };
  }
  async emitirNfse(_req: EmissaoRequest) { return this.naoConfigurado(); }
  async consultarNfse(_chave: string) { return this.naoConfigurado(); }
  async cancelarNfse(_req: CancelamentoRequest) { return this.naoConfigurado(); }
}
