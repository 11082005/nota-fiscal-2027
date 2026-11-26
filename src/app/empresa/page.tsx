"use client";
import { useEffect, useState } from "react";
import { useEmpresa } from "@/lib/store";
import { validarCnpj } from "@/lib/tax";
import type { Empresa, RegimeTributario } from "@/lib/types";

const VAZIA: Empresa = {
  cnpj: "", razaoSocial: "", nomeFantasia: "", inscricaoMunicipal: "", codigoMunicipioIBGE: "", municipio: "", uf: "",
  email: "", regime: "simples_nacional", optanteRegimeRegularIbsCbs: false, aliquotaIssPadrao: 5, serieDps: "1", proximoNumeroDps: 1,
};

const REGIMES: { v: RegimeTributario; t: string }[] = [
  { v: "mei", t: "MEI" },
  { v: "simples_nacional", t: "Simples Nacional" },
  { v: "lucro_presumido", t: "Lucro Presumido" },
  { v: "lucro_real", t: "Lucro Real" },
  { v: "condominio", t: "Condomínio edilício" },
];

export default function EmpresaPage() {
  const [empresa, setEmpresa, ok] = useEmpresa();
  const [f, setF] = useState<Empresa>(VAZIA);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; m: string } | null>(null);
  useEffect(() => { if (ok && empresa) setF({ ...VAZIA, ...empresa }); }, [ok, empresa]);
  const set = <K extends keyof Empresa>(k: K, v: Empresa[K]) => setF((p) => ({ ...p, [k]: v }));

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!validarCnpj(f.cnpj)) return setMsg({ t: "err", m: "CNPJ inválido." });
    if (!/^\d{7}$/.test(f.codigoMunicipioIBGE)) return setMsg({ t: "err", m: "Código IBGE do município precisa ter 7 dígitos." });
    setEmpresa(f);
    setMsg({ t: "ok", m: "Dados salvos." });
  }

  return (
    <>
      <h1>Minha empresa</h1>
      <p className="lead">Dados do prestador que aparecem na NFS-e.</p>
      {msg && <div className={`alert ${msg.t}`}>{msg.m}</div>}
      <form className="card" onSubmit={salvar}>
        <div className="grid">
          <div><label>CNPJ</label><input value={f.cnpj} onChange={(e) => set("cnpj", e.target.value)} placeholder="00.000.000/0001-00" required /></div>
          <div style={{ gridColumn: "span 2" }}><label>Razão social</label><input value={f.razaoSocial} onChange={(e) => set("razaoSocial", e.target.value)} required /></div>
          <div><label>Nome fantasia</label><input value={f.nomeFantasia} onChange={(e) => set("nomeFantasia", e.target.value)} /></div>
          <div><label>Inscrição municipal</label><input value={f.inscricaoMunicipal} onChange={(e) => set("inscricaoMunicipal", e.target.value)} /></div>
          <div><label>Código IBGE do município</label><input value={f.codigoMunicipioIBGE} onChange={(e) => set("codigoMunicipioIBGE", e.target.value.replace(/\D/g, ""))} placeholder="3550308" required /></div>
          <div><label>Município</label><input value={f.municipio} onChange={(e) => set("municipio", e.target.value)} /></div>
          <div><label>UF</label><input value={f.uf} maxLength={2} onChange={(e) => set("uf", e.target.value.toUpperCase())} /></div>
          <div><label>E-mail</label><input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
          <div>
            <label>Regime tributário</label>
            <select value={f.regime} onChange={(e) => set("regime", e.target.value as RegimeTributario)}>
              {REGIMES.map((r) => <option key={r.v} value={r.v}>{r.t}</option>)}
            </select>
          </div>
          <div><label>Alíquota ISS padrão (%)</label><input type="number" step="0.01" min="0" max="5" value={f.aliquotaIssPadrao} onChange={(e) => set("aliquotaIssPadrao", Number(e.target.value))} /></div>
          <div><label>Série da DPS</label><input value={f.serieDps} onChange={(e) => set("serieDps", e.target.value.replace(/\D/g, "").slice(0, 5))} /></div>
          <div><label>Próximo número da DPS</label><input type="number" min="1" value={f.proximoNumeroDps} onChange={(e) => set("proximoNumeroDps", Number(e.target.value))} /></div>
        </div>
        {(f.regime === "simples_nacional" || f.regime === "mei" || f.regime === "condominio") && (
          <div style={{ marginTop: 14 }}>
            <label className="check">
              <input type="checkbox" checked={f.optanteRegimeRegularIbsCbs} onChange={(e) => set("optanteRegimeRegularIbsCbs", e.target.checked)} />
              Optante pelo regime regular de IBS/CBS (LC 214/2025): destaca IBS/CBS e permite aproveitar créditos
            </label>
          </div>
        )}
        <div className="row" style={{ marginTop: 16 }}><button className="btn">Salvar</button></div>
      </form>
    </>
  );
}
