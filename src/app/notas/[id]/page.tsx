"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useNotas } from "@/lib/store";
import { brl } from "@/lib/tax";
import { baixarPdfDanfse } from "@/lib/pdf";

export default function DetalheNota() {
  const { id } = useParams<{ id: string }>();
  const [notas, setNotas, ok] = useNotas();
  const [motivo, setMotivo] = useState("");
  const [msg, setMsg] = useState("");
  const [verXml, setVerXml] = useState(false);
  const n = notas.find((x) => x.id === id);
  if (!ok) return null;
  if (!n) return (<><h1>Nota não encontrada</h1><Link href="/notas">Voltar</Link></>);
  const c = n.calculo;
  const e = n.emitente;

  async function cancelar() {
    if (!n) return;
    const res = await fetch("/api/nfse/cancelar", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chaveAcesso: n.chaveAcesso, cnpjEmitente: e.cnpj, motivo }),
    });
    const r = await res.json();
    if (r.status === "cancelada") setNotas((l) => l.map((x) => (x.id === n.id ? { ...x, status: "cancelada", mensagem: r.mensagem } : x)));
    setMsg(r.mensagem ?? r.erro ?? "");
  }
  function baixarXml() {
    if (!n) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([n.xmlDps], { type: "application/xml" }));
    a.download = `DPS-${n.serie}-${n.numeroDps}.xml`;
    a.click();
  }

  return (
    <>
      <div className="row no-print" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <Link href="/notas">← Notas emitidas</Link>
        <div className="row">
          <button className="btn ghost" onClick={() => setVerXml((v) => !v)}>{verXml ? "Ocultar XML" : "Ver XML da DPS"}</button>
          <button className="btn ghost" onClick={baixarXml}>Baixar XML</button>
          <button className="btn ghost" onClick={() => window.print()}>Imprimir</button>
          <button className="btn" onClick={() => baixarPdfDanfse(n)}>Baixar PDF</button>
        </div>
      </div>
      {n.ambiente === "homologacao" && <div className="alert warn">Documento emitido em homologação: sem valor fiscal.</div>}
      {n.mensagem && <div className="alert ok no-print">{n.mensagem}</div>}

      <div className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>DANFSe · Documento Auxiliar da NFS-e</div>
            <h1 style={{ margin: "2px 0" }}>NFS-e nº {n.numeroNfse ?? "—"}</h1>
            <div className="muted">DPS série {n.serie} nº {n.numeroDps} · competência {n.dados.competencia.split("-").reverse().join("/")}</div>
          </div>
          <span className={`badge ${n.status}`}>{n.status}</span>
        </div>
        {n.chaveAcesso && <p className="mono" style={{ marginBottom: 0 }}>Chave de acesso: {n.chaveAcesso}</p>}
      </div>

      <div className="grid">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Prestador</h2>
          <div><b>{e.razaoSocial}</b></div>
          <div className="mono">CNPJ {e.cnpj}</div>
          {e.inscricaoMunicipal && <div>IM {e.inscricaoMunicipal}</div>}
          <div>{[e.municipio, e.uf].filter(Boolean).join("/")}{e.municipio ? " · " : ""}IBGE {e.codigoMunicipioIBGE}</div>
        </div>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Tomador</h2>
          <div><b>{n.dados.tomador.nome}</b></div>
          <div className="mono">{n.dados.tomador.documento}</div>
          {n.dados.tomador.email && <div>{n.dados.tomador.email}</div>}
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Serviço</h2>
        <div className="muted">cTribNac {n.dados.servico.codigoTributacaoNacional}{n.dados.servico.codigoNbs ? ` · NBS ${n.dados.servico.codigoNbs}` : ""} · cClassTrib {n.dados.cClassTrib}</div>
        <p style={{ whiteSpace: "pre-wrap" }}>{n.dados.servico.descricao}</p>
        <table className="sum">
          <tbody>
            <tr><td>Valor do serviço</td><td className="num">{brl(c.valorServico)}</td></tr>
            <tr><td>(−) Desconto</td><td className="num">{brl(c.desconto)}</td></tr>
            <tr><td>Base de cálculo</td><td className="num">{brl(c.baseCalculo)}</td></tr>
            <tr><td>ISS {n.dados.aliquotaIss}% {c.issRetido ? "(retido)" : ""}</td><td className="num">{brl(c.iss)}</td></tr>
            <tr><td>IRRF / CSLL / INSS</td><td className="num">{brl(c.retencoesFederais.ir)} / {brl(c.retencoesFederais.csll)} / {brl(c.retencoesFederais.inss)}</td></tr>
            {c.retencoesFederais.pis + c.retencoesFederais.cofins > 0 && <tr><td>PIS / COFINS</td><td className="num">{brl(c.retencoesFederais.pis)} / {brl(c.retencoesFederais.cofins)}</td></tr>}
            <tr><td>Base IBS/CBS</td><td className="num">{brl(c.ibsCbs.base)}</td></tr>
            <tr><td>CBS {n.dados.aliquotasIbsCbs.cbs}%</td><td className="num">{brl(c.ibsCbs.cbs)}</td></tr>
            <tr><td>IBS UF {n.dados.aliquotasIbsCbs.ibsUf}% + Mun {n.dados.aliquotasIbsCbs.ibsMun}%</td><td className="num">{brl(c.ibsCbs.ibsTotal)}</td></tr>
            <tr className="total"><td>Valor líquido</td><td className="num">{brl(c.valorLiquido)}</td></tr>
          </tbody>
        </table>
        {c.ibsCbs.informativo && <p className="muted">IBS/CBS informativo (recolhido via DAS).</p>}
      </div>

      {verXml && <pre className="xml no-print">{n.xmlDps}</pre>}

      {n.status === "autorizada" && (
        <div className="card no-print">
          <h2 style={{ marginTop: 0 }}>Cancelar NFS-e</h2>
          {msg && <div className="alert warn">{msg}</div>}
          <label>Motivo (mín. 15 caracteres)</label>
          <input value={motivo} onChange={(ev) => setMotivo(ev.target.value)} />
          <div className="row" style={{ marginTop: 10 }}><button className="btn danger" onClick={cancelar} disabled={motivo.trim().length < 15}>Cancelar nota</button></div>
        </div>
      )}
    </>
  );
}
