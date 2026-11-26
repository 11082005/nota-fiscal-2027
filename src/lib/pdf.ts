import type { jsPDF as JsPDF } from "jspdf";
import type { NotaEmitida } from "./types";
import { brl } from "./tax";

const dataBr = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

/** Gera o DANFSe (Documento Auxiliar da NFS-e) em PDF A4. */
export async function gerarPdfDanfse(n: NotaEmitida): Promise<JsPDF> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const M = 12; // margem
  const W = 210 - 2 * M;
  const e = n.emitente;
  const c = n.calculo;
  let y = M;

  const caixa = (altura: number) => doc.setDrawColor(150).setLineWidth(0.3).rect(M, y, W, altura);
  const titulo = (txt: string) => {
    doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(60).text(txt.toUpperCase(), M + 2, y + 4.5);
    doc.setTextColor(0);
  };
  const campo = (rotulo: string, valor: string, x: number, yy: number, largura = 60) => {
    doc.setFont("helvetica", "normal").setFontSize(7).setTextColor(100).text(rotulo, x, yy);
    doc.setFontSize(9).setTextColor(0);
    const linhas = doc.splitTextToSize(valor || "-", largura);
    doc.text(linhas, x, yy + 4);
    return linhas.length;
  };

  // Marca d'água
  const marca = n.status === "cancelada" ? "CANCELADA" : n.ambiente === "homologacao" ? "SEM VALOR FISCAL" : "";
  if (marca) {
    doc.saveGraphicsState();
    doc.setGState(new (doc as unknown as { GState: new (o: object) => unknown }).GState({ opacity: 0.12 }) as never);
    doc.setFont("helvetica", "bold").setFontSize(56).setTextColor(200, 0, 0);
    doc.text(marca, 105, 160, { align: "center", angle: 35 });
    doc.restoreGraphicsState();
    doc.setTextColor(0);
  }

  // Cabeçalho
  caixa(26);
  doc.setFont("helvetica", "bold").setFontSize(14).text("DANFSe", M + 3, y + 8);
  doc.setFont("helvetica", "normal").setFontSize(8).text("Documento Auxiliar da Nota Fiscal de Serviço Eletrônica", M + 3, y + 13);
  doc.text(n.ambiente === "homologacao" ? "Ambiente: homologação (sem valor fiscal)" : "Ambiente: produção", M + 3, y + 18);
  doc.setFont("helvetica", "bold").setFontSize(12).text(`NFS-e nº ${n.numeroNfse ?? "-"}`, M + W - 3, y + 8, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(8);
  doc.text(`DPS série ${n.serie} nº ${n.numeroDps}`, M + W - 3, y + 13, { align: "right" });
  doc.text(`Emissão ${new Date(n.emitidaEm).toLocaleString("pt-BR")} · Competência ${dataBr(n.dados.competencia)}`, M + W - 3, y + 18, { align: "right" });
  doc.text(`Situação: ${n.status.toUpperCase()}`, M + W - 3, y + 23, { align: "right" });
  y += 28;

  // Chave
  caixa(11);
  campo("CHAVE DE ACESSO", (n.chaveAcesso ?? "-").replace(/(\d{5})(?=\d)/g, "$1 "), M + 2, y + 4, W - 4);
  y += 13;

  // Prestador
  caixa(24);
  titulo("Prestador do serviço");
  campo("Razão social", e.razaoSocial, M + 2, y + 10, 110);
  campo("CNPJ", e.cnpj, M + 120, y + 10);
  campo("Município", `${[e.municipio, e.uf].filter(Boolean).join("/") || "-"} (IBGE ${e.codigoMunicipioIBGE})`, M + 2, y + 18, 110);
  campo("Inscrição municipal", e.inscricaoMunicipal ?? "-", M + 120, y + 18);
  y += 26;

  // Tomador
  const t = n.dados.tomador;
  caixa(24);
  titulo("Tomador do serviço");
  campo("Nome / razão social", t.nome, M + 2, y + 10, 110);
  campo(t.documento.replace(/\D/g, "").length === 11 ? "CPF" : "CNPJ", t.documento, M + 120, y + 10);
  campo("E-mail", t.email ?? "-", M + 2, y + 18, 110);
  campo("Município", [t.municipio, t.uf].filter(Boolean).join("/") || "-", M + 120, y + 18);
  y += 26;

  // Serviço
  const desc = doc.setFontSize(9).splitTextToSize(n.dados.servico.descricao, W - 4) as string[];
  const hServ = 20 + desc.length * 4;
  caixa(hServ);
  titulo("Discriminação do serviço");
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(80);
  doc.text(
    `Código de tributação nacional ${n.dados.servico.codigoTributacaoNacional}` +
      (n.dados.servico.codigoNbs ? ` · NBS ${n.dados.servico.codigoNbs}` : "") +
      ` · cClassTrib ${n.dados.cClassTrib}`,
    M + 2, y + 10,
  );
  doc.setFontSize(9).setTextColor(0).text(desc, M + 2, y + 16);
  y += hServ + 2;

  // Valores
  const r = c.retencoesFederais;
  const linhas: [string, string][] = [
    ["Valor do serviço", brl(c.valorServico)],
    ["(-) Desconto incondicionado", brl(c.desconto)],
    ["Base de cálculo", brl(c.baseCalculo)],
    [`ISS (${n.dados.aliquotaIss}%)${c.issRetido ? " - retido pelo tomador" : ""}`, brl(c.iss)],
    ["IRRF retido", brl(r.ir)],
    ["CSLL retida", brl(r.csll)],
    ["INSS retido", brl(r.inss)],
    ...(r.pis + r.cofins > 0 ? ([["PIS / COFINS retidos", `${brl(r.pis)} / ${brl(r.cofins)}`]] as [string, string][]) : []),
  ];
  const ibs: [string, string][] = [
    ["Base de cálculo IBS/CBS", brl(c.ibsCbs.base)],
    [`CBS (${n.dados.aliquotasIbsCbs.cbs}%)`, brl(c.ibsCbs.cbs)],
    [`IBS estadual (${n.dados.aliquotasIbsCbs.ibsUf}%)`, brl(c.ibsCbs.ibsUf)],
    [`IBS municipal (${n.dados.aliquotasIbsCbs.ibsMun}%)`, brl(c.ibsCbs.ibsMun)],
    ["Total IBS + CBS", brl(c.ibsCbs.total)],
  ];
  const hVal = 12 + Math.max(linhas.length, ibs.length) * 5 + 12;
  caixa(hVal);
  titulo("Valores e tributos");
  const meio = M + W / 2;
  doc.setDrawColor(200).line(meio, y + 7, meio, y + hVal - 12);
  const tabela = (itens: [string, string][], x0: number, x1: number) =>
    itens.forEach(([k, v], i) => {
      const yy = y + 12 + i * 5;
      doc.setFont("helvetica", "normal").setFontSize(8.5).text(k, x0, yy);
      doc.text(v, x1, yy, { align: "right" });
    });
  tabela(linhas, M + 2, meio - 3);
  doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(60).text("REFORMA TRIBUTÁRIA (LC 214/2025)", meio + 3, y + 4.5);
  doc.setTextColor(0);
  tabela(ibs, meio + 3, M + W - 2);
  doc.setDrawColor(150).line(M, y + hVal - 9, M + W, y + hVal - 9);
  doc.setFont("helvetica", "bold").setFontSize(11);
  doc.text("VALOR LÍQUIDO DA NFS-e", M + 2, y + hVal - 3);
  doc.text(brl(c.valorLiquido), M + W - 2, y + hVal - 3, { align: "right" });
  y += hVal + 2;

  // Observações
  const obs = [
    c.ibsCbs.informativo ? "IBS/CBS informativo: prestador no regime simplificado, recolhimento via DAS." : "",
    n.ambiente === "homologacao" ? "Documento emitido em ambiente de homologação, sem valor fiscal." : "",
    n.status === "cancelada" ? "NFS-e cancelada." : "",
  ].filter(Boolean);
  if (obs.length) {
    caixa(8 + obs.length * 4.5);
    titulo("Informações complementares");
    doc.setFont("helvetica", "normal").setFontSize(8.5);
    obs.forEach((o, i) => doc.text(o, M + 2, y + 10 + i * 4.5));
  }

  doc.setFontSize(7).setTextColor(120).text("Gerado por Nota Fiscal 2027", 105, 290, { align: "center" });
  return doc;
}

export async function baixarPdfDanfse(n: NotaEmitida) {
  const doc = await gerarPdfDanfse(n);
  doc.save(`NFSe-${n.serie}-${n.numeroDps}.pdf`);
}
