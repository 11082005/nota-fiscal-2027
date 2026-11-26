import type { CalculoTributos, DadosEmissao, Empresa } from "./types";
import { apenasDigitos } from "./tax";

const esc = (s: string) =>
  (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n2 = (n: number) => n.toFixed(2);

/**
 * Identificador da DPS no padrão nacional:
 * "DPS" + cMun(7) + tpInsc(1) + inscrição(14) + série(5) + nDPS(15)
 */
export function idDps(empresa: Empresa, numero: number): string {
  const doc = apenasDigitos(empresa.cnpj).padStart(14, "0");
  const tpInsc = doc.length === 14 ? "2" : "1";
  return (
    "DPS" +
    empresa.codigoMunicipioIBGE.padStart(7, "0") +
    tpInsc +
    doc +
    apenasDigitos(empresa.serieDps).padStart(5, "0") +
    String(numero).padStart(15, "0")
  );
}

/**
 * Gera o XML da DPS (Declaração de Prestação de Serviço) inspirado no leiaute nacional
 * da NFS-e (v1.01) com o grupo IBSCBS previsto pela reforma tributária.
 * Não é assinado: a assinatura com certificado A1 é feita pelo provedor real.
 */
export function gerarXmlDps(
  empresa: Empresa,
  dados: DadosEmissao,
  calculo: CalculoTributos,
  numero: number,
  ambiente: "homologacao" | "producao",
): string {
  const id = idDps(empresa, numero);
  const tomDoc = apenasDigitos(dados.tomador.documento);
  const tagTom = tomDoc.length === 14 ? "CNPJ" : "CPF";
  const r = calculo.retencoesFederais;
  return `<?xml version="1.0" encoding="UTF-8"?>
<DPS xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.01">
  <infDPS Id="${id}">
    <tpAmb>${ambiente === "producao" ? 1 : 2}</tpAmb>
    <dhEmi>${new Date().toISOString()}</dhEmi>
    <verAplic>nota-fiscal-2027-0.1</verAplic>
    <serie>${esc(empresa.serieDps)}</serie>
    <nDPS>${numero}</nDPS>
    <dCompet>${dados.competencia}</dCompet>
    <tpEmit>1</tpEmit>
    <cLocEmi>${empresa.codigoMunicipioIBGE}</cLocEmi>
    <prest>
      <CNPJ>${apenasDigitos(empresa.cnpj)}</CNPJ>
      ${empresa.inscricaoMunicipal ? `<IM>${esc(empresa.inscricaoMunicipal)}</IM>` : ""}
      <xNome>${esc(empresa.razaoSocial)}</xNome>
      <regTrib>
        <opSimpNac>${empresa.regime === "mei" ? 2 : empresa.regime === "simples_nacional" ? 3 : 1}</opSimpNac>
        <regEspTrib>0</regEspTrib>
      </regTrib>
    </prest>
    <toma>
      <${tagTom}>${tomDoc}</${tagTom}>
      <xNome>${esc(dados.tomador.nome)}</xNome>
      ${dados.tomador.email ? `<email>${esc(dados.tomador.email)}</email>` : ""}
    </toma>
    <serv>
      <locPrest><cLocPrestacao>${empresa.codigoMunicipioIBGE}</cLocPrestacao></locPrest>
      <cServ>
        <cTribNac>${esc(dados.servico.codigoTributacaoNacional)}</cTribNac>
        <xDescServ>${esc(dados.servico.descricao)}</xDescServ>
        ${dados.servico.codigoNbs ? `<cNBS>${esc(dados.servico.codigoNbs)}</cNBS>` : ""}
      </cServ>
    </serv>
    <valores>
      <vServPrest><vServ>${n2(calculo.valorServico)}</vServ></vServPrest>
      ${calculo.desconto > 0 ? `<vDescCondIncond><vDescIncond>${n2(calculo.desconto)}</vDescIncond></vDescCondIncond>` : ""}
      <trib>
        <tribMun>
          <tribISSQN>1</tribISSQN>
          <pAliq>${n2(dados.aliquotaIss)}</pAliq>
          <tpRetISSQN>${calculo.issRetido ? 2 : 1}</tpRetISSQN>
        </tribMun>
        <tribFed>
          <vRetIRRF>${n2(r.ir)}</vRetIRRF>
          <vRetCSLL>${n2(r.csll)}</vRetCSLL>
          <vRetCP>${n2(r.inss)}</vRetCP>
          ${r.pis + r.cofins > 0 ? `<piscofins><vPis>${n2(r.pis)}</vPis><vCofins>${n2(r.cofins)}</vCofins></piscofins>` : ""}
        </tribFed>
      </trib>
    </valores>
    <IBSCBS>
      <cClassTrib>${esc(dados.cClassTrib)}</cClassTrib>
      <valores>
        <vBC>${n2(calculo.ibsCbs.base)}</vBC>
        <uf><pIBSUF>${dados.aliquotasIbsCbs.ibsUf.toFixed(4)}</pIBSUF><vIBSUF>${n2(calculo.ibsCbs.ibsUf)}</vIBSUF></uf>
        <mun><pIBSMun>${dados.aliquotasIbsCbs.ibsMun.toFixed(4)}</pIBSMun><vIBSMun>${n2(calculo.ibsCbs.ibsMun)}</vIBSMun></mun>
        <fed><pCBS>${dados.aliquotasIbsCbs.cbs.toFixed(4)}</pCBS><vCBS>${n2(calculo.ibsCbs.cbs)}</vCBS></fed>
      </valores>
    </IBSCBS>
  </infDPS>
</DPS>
`.replace(/\n\s*\n/g, "\n");
}
