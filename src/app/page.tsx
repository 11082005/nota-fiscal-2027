"use client";
import Link from "next/link";
import { useEmpresa, useNotas, useRecebidas } from "@/lib/store";
import { brl, round2 } from "@/lib/tax";

export default function Painel() {
  const [empresa, , ok] = useEmpresa();
  const [notas] = useNotas();
  const [recebidas] = useRecebidas();
  const autorizadas = notas.filter((n) => n.status === "autorizada");
  const faturado = round2(autorizadas.reduce((s, n) => s + n.calculo.baseCalculo, 0));
  const iss = round2(autorizadas.reduce((s, n) => s + n.calculo.iss, 0));
  const ibsCbsDebito = round2(autorizadas.filter((n) => !n.calculo.ibsCbs.informativo).reduce((s, n) => s + n.calculo.ibsCbs.total, 0));
  const credito = round2(recebidas.filter((r) => r.aproveitaCredito).reduce((s, r) => s + r.cbs + r.ibs, 0));
  const retido = round2(recebidas.reduce((s, r) => s + r.issRetido + r.irRetido + r.pisCofinsCsllRetido + r.inssRetido, 0));

  return (
    <>
      <h1>Painel</h1>
      <p className="lead">{empresa ? empresa.razaoSocial : "Comece cadastrando sua empresa ou condomínio."}</p>
      {ok && !empresa && (
        <div className="alert warn">
          Nenhuma empresa cadastrada. <Link href="/empresa">Cadastrar agora</Link>
        </div>
      )}
      <div className="alert warn">
        Ambiente de <b>homologação simulado</b>: as notas geradas aqui não têm valor fiscal. A emissão real exige certificado A1 e
        a ligação com a API nacional ou um intermediário.
      </div>
      <div className="grid">
        <div className="card stat"><div className="label">Faturado (autorizadas)</div><div className="value">{brl(faturado)}</div></div>
        <div className="card stat"><div className="label">ISS destacado</div><div className="value">{brl(iss)}</div></div>
        <div className="card stat"><div className="label">IBS/CBS a débito</div><div className="value">{brl(ibsCbsDebito)}</div></div>
        <div className="card stat"><div className="label">Crédito IBS/CBS (recebidas)</div><div className="value">{brl(credito)}</div></div>
        <div className="card stat"><div className="label">IBS/CBS estimado a pagar</div><div className="value">{brl(Math.max(0, round2(ibsCbsDebito - credito)))}</div></div>
        <div className="card stat"><div className="label">Retenções a recolher</div><div className="value">{brl(retido)}</div></div>
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <Link className="btn" href="/emitir">Emitir NFS-e</Link>
        <Link className="btn ghost" href="/recebidas">Lançar nota recebida</Link>
      </div>
      <h2>Últimas notas</h2>
      <div className="card table-wrap">
        {notas.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Nenhuma nota emitida ainda.</p>
        ) : (
          <table>
            <thead><tr><th>DPS</th><th>Tomador</th><th>Status</th><th className="num">Valor</th></tr></thead>
            <tbody>
              {notas.slice(0, 5).map((n) => (
                <tr key={n.id}>
                  <td><Link href={`/notas/${n.id}`}>{n.serie}/{n.numeroDps}</Link></td>
                  <td>{n.dados.tomador.nome}</td>
                  <td><span className={`badge ${n.status}`}>{n.status}</span></td>
                  <td className="num">{brl(n.calculo.baseCalculo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
