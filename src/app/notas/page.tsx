"use client";
import Link from "next/link";
import { useNotas } from "@/lib/store";
import { brl } from "@/lib/tax";
import { baixarPdfDanfse } from "@/lib/pdf";

export default function Notas() {
  const [notas] = useNotas();
  function exportarCsv() {
    const linhas = [["serie", "dps", "nfse", "chave", "status", "emissao", "tomador", "documento", "valor", "iss", "cbs", "ibs", "liquido"]];
    for (const n of notas)
      linhas.push([n.serie, String(n.numeroDps), n.numeroNfse ?? "", n.chaveAcesso ?? "", n.status, n.emitidaEm, n.dados.tomador.nome, n.dados.tomador.documento,
        n.calculo.baseCalculo.toFixed(2), n.calculo.iss.toFixed(2), n.calculo.ibsCbs.cbs.toFixed(2), n.calculo.ibsCbs.ibsTotal.toFixed(2), n.calculo.valorLiquido.toFixed(2)]);
    const csv = linhas.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    a.download = "notas-emitidas.csv";
    a.click();
  }
  return (
    <>
      <h1>Notas emitidas</h1>
      <p className="lead">Histórico de DPS/NFS-e enviadas.</p>
      <div className="row no-print" style={{ marginBottom: 12 }}>
        <Link className="btn" href="/emitir">Nova NFS-e</Link>
        <button className="btn ghost" onClick={exportarCsv} disabled={!notas.length}>Exportar CSV</button>
      </div>
      <div className="card table-wrap">
        {notas.length === 0 ? <p className="muted" style={{ margin: 0 }}>Nenhuma nota ainda.</p> : (
          <table>
            <thead><tr><th>DPS</th><th>Emissão</th><th>Tomador</th><th>Status</th><th className="num">Valor</th><th className="num">IBS/CBS</th><th></th></tr></thead>
            <tbody>
              {notas.map((n) => (
                <tr key={n.id}>
                  <td><Link href={`/notas/${n.id}`}>{n.serie}/{n.numeroDps}</Link></td>
                  <td>{new Date(n.emitidaEm).toLocaleString("pt-BR")}</td>
                  <td>{n.dados.tomador.nome}</td>
                  <td><span className={`badge ${n.status}`}>{n.status}</span></td>
                  <td className="num">{brl(n.calculo.baseCalculo)}</td>
                  <td className="num">{brl(n.calculo.ibsCbs.total)}</td>
                  <td><button className="btn ghost" onClick={() => baixarPdfDanfse(n)}>PDF</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
