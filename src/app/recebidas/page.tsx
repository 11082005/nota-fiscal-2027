"use client";
import { useState } from "react";
import { uid, useEmpresa, useRecebidas } from "@/lib/store";
import { brl, round2 } from "@/lib/tax";
import type { NotaRecebida } from "@/lib/types";

const VAZIA: Omit<NotaRecebida, "id"> = {
  chaveAcesso: "", numero: "", prestadorDocumento: "", prestadorNome: "", dataEmissao: new Date().toISOString().slice(0, 10),
  descricao: "", valor: 0, issRetido: 0, irRetido: 0, pisCofinsCsllRetido: 0, inssRetido: 0, cbs: 0, ibs: 0, aproveitaCredito: true,
};

export default function Recebidas() {
  const [lista, setLista] = useRecebidas();
  const [empresa] = useEmpresa();
  const [f, setF] = useState(VAZIA);
  const num = (k: keyof NotaRecebida) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: Number(e.target.value) });
  const regular = !empresa || !["simples_nacional", "mei", "condominio"].includes(empresa.regime) || empresa.optanteRegimeRegularIbsCbs;

  function add(e: React.FormEvent) {
    e.preventDefault();
    setLista((l) => [{ ...f, id: uid(), aproveitaCredito: regular && f.aproveitaCredito }, ...l]);
    setF(VAZIA);
  }
  const tot = (k: keyof NotaRecebida) => round2(lista.reduce((s, r) => s + (r[k] as number), 0));
  const credito = round2(lista.filter((r) => r.aproveitaCredito).reduce((s, r) => s + r.cbs + r.ibs, 0));

  return (
    <>
      <h1>Notas recebidas</h1>
      <p className="lead">Serviços contratados (portaria, limpeza, manutenção...). Controle de retenções e créditos de IBS/CBS.</p>
      {!regular && <div className="alert warn">Sua empresa está no regime simplificado sem opção pelo regime regular: créditos de IBS/CBS não são aproveitados.</div>}
      <div className="grid">
        <div className="card stat"><div className="label">Total recebido</div><div className="value">{brl(tot("valor"))}</div></div>
        <div className="card stat"><div className="label">ISS retido a recolher</div><div className="value">{brl(tot("issRetido"))}</div></div>
        <div className="card stat"><div className="label">Federais retidos (IR, CSRF, INSS)</div><div className="value">{brl(round2(tot("irRetido") + tot("pisCofinsCsllRetido") + tot("inssRetido")))}</div></div>
        <div className="card stat"><div className="label">Crédito IBS/CBS</div><div className="value">{brl(credito)}</div></div>
      </div>
      <form className="card" onSubmit={add}>
        <h2 style={{ marginTop: 0 }}>Lançar nota</h2>
        <div className="grid">
          <div><label>Número</label><input value={f.numero} onChange={(e) => setF({ ...f, numero: e.target.value })} required /></div>
          <div><label>Chave de acesso (opcional)</label><input value={f.chaveAcesso} onChange={(e) => setF({ ...f, chaveAcesso: e.target.value })} /></div>
          <div><label>CNPJ/CPF do prestador</label><input value={f.prestadorDocumento} onChange={(e) => setF({ ...f, prestadorDocumento: e.target.value })} required /></div>
          <div><label>Prestador</label><input value={f.prestadorNome} onChange={(e) => setF({ ...f, prestadorNome: e.target.value })} required /></div>
          <div><label>Data de emissão</label><input type="date" value={f.dataEmissao} onChange={(e) => setF({ ...f, dataEmissao: e.target.value })} /></div>
          <div><label>Valor (R$)</label><input type="number" step="0.01" value={f.valor || ""} onChange={num("valor")} required /></div>
          <div><label>ISS retido (R$)</label><input type="number" step="0.01" value={f.issRetido || ""} onChange={num("issRetido")} /></div>
          <div><label>IRRF retido (R$)</label><input type="number" step="0.01" value={f.irRetido || ""} onChange={num("irRetido")} /></div>
          <div><label>CSRF retido (R$)</label><input type="number" step="0.01" value={f.pisCofinsCsllRetido || ""} onChange={num("pisCofinsCsllRetido")} /></div>
          <div><label>INSS retido (R$)</label><input type="number" step="0.01" value={f.inssRetido || ""} onChange={num("inssRetido")} /></div>
          <div><label>CBS destacada (R$)</label><input type="number" step="0.01" value={f.cbs || ""} onChange={num("cbs")} /></div>
          <div><label>IBS destacado (R$)</label><input type="number" step="0.01" value={f.ibs || ""} onChange={num("ibs")} /></div>
        </div>
        <div style={{ marginTop: 12 }}><label>Descrição</label><input value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} /></div>
        {regular && <label className="check" style={{ marginTop: 12 }}><input type="checkbox" checked={f.aproveitaCredito} onChange={(e) => setF({ ...f, aproveitaCredito: e.target.checked })} /> Aproveitar crédito de IBS/CBS</label>}
        <div className="row" style={{ marginTop: 14 }}><button className="btn">Lançar</button></div>
      </form>
      <div className="card table-wrap">
        {lista.length === 0 ? <p className="muted" style={{ margin: 0 }}>Nenhuma nota recebida lançada.</p> : (
          <table>
            <thead><tr><th>Nº</th><th>Prestador</th><th>Data</th><th className="num">Valor</th><th className="num">Retenções</th><th className="num">IBS/CBS</th><th></th></tr></thead>
            <tbody>
              {lista.map((r) => (
                <tr key={r.id}>
                  <td>{r.numero}</td><td>{r.prestadorNome}<div className="mono muted">{r.prestadorDocumento}</div></td>
                  <td>{r.dataEmissao.split("-").reverse().join("/")}</td>
                  <td className="num">{brl(r.valor)}</td>
                  <td className="num">{brl(round2(r.issRetido + r.irRetido + r.pisCofinsCsllRetido + r.inssRetido))}</td>
                  <td className="num">{brl(round2(r.cbs + r.ibs))}{r.aproveitaCredito ? " ✓" : ""}</td>
                  <td><button className="btn danger" onClick={() => setLista((l) => l.filter((x) => x.id !== r.id))}>Remover</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
