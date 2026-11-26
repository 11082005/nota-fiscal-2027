import type { Ambiente, CancelamentoRequest, EmissaoRequest, EmissaoResponse, FiscalProvider } from "./types";

/**
 * Intermediário (Focus NFe). O intermediário guarda o certificado do cliente e
 * fala com o padrão nacional ou com a prefeitura. Ativar com FOCUSNFE_TOKEN.
 * Homologação: https://homologacao.focusnfe.com.br  Produção: https://api.focusnfe.com.br
 */
export class FocusNfeProvider implements FiscalProvider {
  readonly nome = "focusnfe";
  constructor(readonly ambiente: Ambiente, private token?: string) {}

  private get baseUrl() {
    return this.ambiente === "producao" ? "https://api.focusnfe.com.br" : "https://homologacao.focusnfe.com.br";
  }

  async emitirNfse(req: EmissaoRequest): Promise<EmissaoResponse> {
    if (!this.token) return { status: "rejeitada", mensagem: "FOCUSNFE_TOKEN não configurado." };
    const ref = `dps-${req.emitente.serieDps}-${req.numeroDps}`;
    const res = await fetch(`${this.baseUrl}/v2/nfsen?ref=${encodeURIComponent(ref)}`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${this.token}:`).toString("base64"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data_emissao: new Date().toISOString(),
        data_competencia: req.dados.competencia,
        codigo_municipio_emissora: req.emitente.codigoMunicipioIBGE,
        cnpj_prestador: req.emitente.cnpj.replace(/\D/g, ""),
        razao_social_tomador: req.dados.tomador.nome,
        cpf_cnpj_tomador: req.dados.tomador.documento.replace(/\D/g, ""),
        codigo_tributacao_nacional_iss: req.dados.servico.codigoTributacaoNacional,
        descricao_servico: req.dados.servico.descricao,
        valor_servico: req.calculo.valorServico,
        aliquota_iss: req.dados.aliquotaIss,
        iss_retido: req.calculo.issRetido,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, string>;
    if (!res.ok) return { status: "rejeitada", mensagem: body.mensagem ?? `HTTP ${res.status}` };
    return { status: "processando", mensagem: `Enviada ao intermediário (ref ${ref}).` };
  }

  async consultarNfse(chaveAcesso: string): Promise<EmissaoResponse> {
    return { status: "processando", chaveAcesso };
  }

  async cancelarNfse(req: CancelamentoRequest): Promise<EmissaoResponse> {
    return { status: "processando", chaveAcesso: req.chaveAcesso, mensagem: "Cancelamento via intermediário não implementado." };
  }
}
