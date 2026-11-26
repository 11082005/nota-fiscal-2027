"use client";
import { useState } from "react";
import { uid, useTomadores } from "@/lib/store";
import { validarDocumento } from "@/lib/tax";
import type { Tomador } from "@/lib/types";

const VAZIO: Omit<Tomador, "id"> = { documento: "", nome: "", email: "", codigoMunicipioIBGE: "", municipio: "", uf: "" };

export default function Clientes() {
  const [lista, setLista] = useTomadores();
  const [f, setF] = useState(VAZIO);
  const [erro, setErro] = useState("");

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!validarDocumento(f.documento)) return setErro("CPF/CNPJ inválido.");
    setErro("");
    setLista((l) => [{ ...f, id: uid() }, ...l]);
    setF(VAZIO);
  }

  return (
    <>
      <h1>Tomadores</h1>
      <p className="lead">Clientes, condôminos ou empresas que recebem o serviço.</p>
      {erro && <div className="alert err">{erro}</div>}
      <form className="card" onSubmit={add}>
        <div className="grid">
          <div><label>CPF ou CNPJ</label><input value={f.documento} onChange={(e) => setF({ ...f, documento: e.target.value })} required /></div>
          <div style={{ gridColumn: "span 2" }}><label>Nome / razão social</label><input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} required /></div>
          <div><label>E-mail</label><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div><label>Município</label><input value={f.municipio} onChange={(e) => setF({ ...f, municipio: e.target.value })} /></div>
          <div><label>UF</label><input maxLength={2} value={f.uf} onChange={(e) => setF({ ...f, uf: e.target.value.toUpperCase() })} /></div>
        </div>
        <div className="row" style={{ marginTop: 14 }}><button className="btn">Adicionar tomador</button></div>
      </form>
      <div className="card table-wrap">
        {lista.length === 0 ? <p className="muted" style={{ margin: 0 }}>Nenhum tomador cadastrado.</p> : (
          <table>
            <thead><tr><th>Documento</th><th>Nome</th><th>E-mail</th><th>Local</th><th></th></tr></thead>
            <tbody>
              {lista.map((t) => (
                <tr key={t.id}>
                  <td className="mono">{t.documento}</td><td>{t.nome}</td><td>{t.email}</td>
                  <td>{[t.municipio, t.uf].filter(Boolean).join("/")}</td>
                  <td><button className="btn danger" onClick={() => setLista((l) => l.filter((x) => x.id !== t.id))}>Remover</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
