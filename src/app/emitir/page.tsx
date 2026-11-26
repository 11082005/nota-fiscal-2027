"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { uid, useEmpresa, useNotas, useTomadores } from "@/lib/store";
import { SERVICO_EXEMPLO, TOMADORES_EXEMPLO } from "@/lib/exemplo";
import { aliquotasPorAno, brl, calcularTributos, RETENCOES_ZERADAS } from "@/lib/tax";
import type { AliquotasIbsCbs, DadosEmissao, ItemServico, NotaEmitida, Retencoes, Tomador } from "@/lib/types";

const hoje = () => new Date().toISOString().slice(0, 10);

export default function Emitir() {
  const router = useRouter();
  const [empresa, setEmpresa, ok] = useEmpresa();
  const [tomadores, setTomadores] = useTomadores();
  const [, setNotas] = useNotas();

  const [tomadorId, setTomadorId] = useState("");
  const [tomNovo, setTomNovo] = useState<Omit<Tomador, "id">>({ documento: "", nome: "", email: "" });
  const [servico, setServico] = useState<ItemServico>({ codigoTributacaoNacional: "", codigoNbs: "", descricao: "", valor: 0, desconto: 0 });
  const [competencia, setCompetencia] = useState(hoje());
  const [aliquotaIss, setAliquotaIss] = useState(5);
  const [retencoes, setRetencoes] = useState<Retencoes>(RETENCOES_ZERADAS);
  const [aliq, setAliq] = useState<AliquotasIbsCbs>(aliquotasPorAno(new Date().getFullYear()));
  const [cClassTrib, setCClassTrib] = useState("000001");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!ok || !new URLSearchParams(window.location.search).has("exemplo")) return;
    const { competencia: comp, ...serv } = SERVICO_EXEMPLO;
    setServico((s) => ({ ...s, ...serv }));
    setCompetencia(comp);
    setTomadorId(TOMADORES_EXEMPLO[0].id);
  }, [ok]);
  useEffect(() => { if (empresa) setAliquotaIss(empresa.aliquotaIssPadrao); }, [empresa]);
  useEffect(() => { setAliq(aliquotasPorAno(Number(competencia.slice(0, 4)))); }, [competencia]);

  const tomador: Tomador | null = tomadorId ? tomadores.find((t) => t.id === tomadorId) ?? null : tomNovo.documento ? { ...tomNovo, id: "novo" } : null;
  const calculo = useMemo(
    () => (empresa ? calcularTributos({ servico, aliquotaIss, retencoes, aliquotasIbsCbs: aliq, competencia }, empresa) : null),
    [empresa, servico, aliquotaIss, retencoes, aliq, competencia],
  );

  if (ok && !empresa)
    return (<><h1>Emitir NFS-e</h1><div className="alert warn">Cadastre sua empresa antes. <Link href="/empresa">Minha empresa</Link></div></>);
  if (!empresa || !calculo) return null;

  async function emitir(e: React.FormEvent) {
    e.preventDefault();
    if (!empresa || !tomador) return setErro("Informe o tomador.");
    setErro("");
    setEnviando(true);
    let tom = tomador;
    if (tom.id === "novo") {
      tom = { ...tomNovo, id: uid() };
      setTomadores((l) => [tom, ...l]);
      setTomadorId(tom.id);
    }
    const dados: DadosEmissao = { tomador: tom, servico, competencia, aliquotaIss, retencoes, aliquotasIbsCbs: aliq, cClassTrib };
    try {
      const res = await fetch("/api/nfse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emitente: empresa, dados, numeroDps: empresa.proximoNumeroDps }),
      });
      const nota = (await res.json()) as NotaEmitida & { erro?: string };
      if (nota.erro) throw new Error(nota.erro);
      setNotas((l) => [nota, ...l]);
      if (nota.status !== "rejeitada") {
        setEmpresa({ ...empresa, proximoNumeroDps: empresa.proximoNumeroDps + 1 });
        router.push(`/notas/${nota.id}`);
      } else setErro(nota.mensagem ?? "Rejeitada");
    } catch (err) {
      setErro(String((err as Error).message));
    } finally {
      setEnviando(false);
    }
  }

  const ret = (k: keyof Retencoes, v: number | boolean) => setRetencoes((r) => ({ ...r, [k]: v }));
  const ano = Number(competencia.slice(0, 4));

  return (
    <>
      <h1>Emitir NFS-e</h1>
      <p className="lead">DPS {empresa.serieDps}/{empresa.proximoNumeroDps} · {empresa.razaoSocial}</p>
      {tomadorId === TOMADORES_EXEMPLO[0].id && servico.descricao === SERVICO_EXEMPLO.descricao && (
        <div className="alert ok">Dados de exemplo preenchidos. Confira e clique em &quot;Emitir NFS-e&quot; no final da página.</div>
      )}
      {erro && <div className="alert err">{erro}</div>}
      <form onSubmit={emitir}>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Tomador</h2>
          <div className="grid">
            <div>
              <label>Selecionar cadastrado</label>
              <select value={tomadorId} onChange={(e) => setTomadorId(e.target.value)}>
                <option value="">— novo tomador —</option>
                {tomadores.map((t) => <option key={t.id} value={t.id}>{t.nome} ({t.documento})</option>)}
              </select>
            </div>
            {!tomadorId && (<>
              <div><label>CPF ou CNPJ</label><input value={tomNovo.documento} onChange={(e) => setTomNovo({ ...tomNovo, documento: e.target.value })} required /></div>
              <div><label>Nome</label><input value={tomNovo.nome} onChange={(e) => setTomNovo({ ...tomNovo, nome: e.target.value })} required /></div>
              <div><label>E-mail</label><input type="email" value={tomNovo.email} onChange={(e) => setTomNovo({ ...tomNovo, email: e.target.value })} /></div>
            </>)}
          </div>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Serviço</h2>
          <div className="grid">
            <div>
              <label>Código de tributação nacional (cTribNac)</label>
              <input list="ctrib" value={servico.codigoTributacaoNacional} onChange={(e) => setServico({ ...servico, codigoTributacaoNacional: e.target.value.replace(/\D/g, "").slice(0, 6) })} placeholder="010101" required />
              <datalist id="ctrib">
                <option value="010101">Análise e desenvolvimento de sistemas</option>
                <option value="170101">Assessoria ou consultoria</option>
                <option value="071001">Limpeza e conservação de imóveis</option>
              </datalist>
            </div>
            <div><label>Código NBS (opcional)</label><input value={servico.codigoNbs} onChange={(e) => setServico({ ...servico, codigoNbs: e.target.value })} /></div>
            <div><label>Competência</label><input type="date" value={competencia} onChange={(e) => setCompetencia(e.target.value)} required /></div>
            <div><label>Valor do serviço (R$)</label><input type="number" step="0.01" min="0" value={servico.valor || ""} onChange={(e) => setServico({ ...servico, valor: Number(e.target.value) })} required /></div>
            <div><label>Desconto incondicionado (R$)</label><input type="number" step="0.01" min="0" value={servico.desconto || ""} onChange={(e) => setServico({ ...servico, desconto: Number(e.target.value) })} /></div>
          </div>
          <div style={{ marginTop: 12 }}><label>Descrição</label><textarea value={servico.descricao} onChange={(e) => setServico({ ...servico, descricao: e.target.value })} required /></div>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Tributos</h2>
          <div className="grid">
            <div><label>Alíquota ISS (%)</label><input type="number" step="0.01" min="0" max="5" value={aliquotaIss} onChange={(e) => setAliquotaIss(Number(e.target.value))} /></div>
            <div style={{ alignSelf: "end" }}><label className="check"><input type="checkbox" checked={retencoes.issRetido} onChange={(e) => ret("issRetido", e.target.checked)} /> ISS retido pelo tomador</label></div>
            <div><label>IRRF (%)</label><input type="number" step="0.01" min="0" value={retencoes.ir || ""} onChange={(e) => ret("ir", Number(e.target.value))} /></div>
            <div><label>CSLL (%)</label><input type="number" step="0.01" min="0" value={retencoes.csll || ""} onChange={(e) => ret("csll", Number(e.target.value))} /></div>
            <div><label>INSS (%)</label><input type="number" step="0.01" min="0" value={retencoes.inss || ""} onChange={(e) => ret("inss", Number(e.target.value))} /></div>
            {ano < 2027 && (<>
              <div><label>PIS (%)</label><input type="number" step="0.01" min="0" value={retencoes.pis || ""} onChange={(e) => ret("pis", Number(e.target.value))} /></div>
              <div><label>COFINS (%)</label><input type="number" step="0.01" min="0" value={retencoes.cofins || ""} onChange={(e) => ret("cofins", Number(e.target.value))} /></div>
            </>)}
          </div>
          <h2>IBS / CBS {ano >= 2027 ? "(2027: PIS/COFINS extintos)" : "(ano-teste)"}</h2>
          <div className="grid">
            <div><label>cClassTrib</label><input value={cClassTrib} onChange={(e) => setCClassTrib(e.target.value.replace(/\D/g, "").slice(0, 6))} /></div>
            <div><label>CBS (%)</label><input type="number" step="0.0001" min="0" value={aliq.cbs} onChange={(e) => setAliq({ ...aliq, cbs: Number(e.target.value) })} /></div>
            <div><label>IBS estadual (%)</label><input type="number" step="0.0001" min="0" value={aliq.ibsUf} onChange={(e) => setAliq({ ...aliq, ibsUf: Number(e.target.value) })} /></div>
            <div><label>IBS municipal (%)</label><input type="number" step="0.0001" min="0" value={aliq.ibsMun} onChange={(e) => setAliq({ ...aliq, ibsMun: Number(e.target.value) })} /></div>
          </div>
          {calculo.ibsCbs.informativo && (
            <p className="muted" style={{ marginBottom: 0 }}>Regime simplificado sem opção pelo regime regular: IBS/CBS aparece de forma informativa e é recolhido no DAS.</p>
          )}
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Resumo</h2>
          <table className="sum">
            <tbody>
              <tr><td>Valor do serviço</td><td className="num">{brl(calculo.valorServico)}</td></tr>
              <tr><td>(−) Desconto</td><td className="num">{brl(calculo.desconto)}</td></tr>
              <tr><td>ISS ({aliquotaIss}%) {calculo.issRetido ? "retido" : ""}</td><td className="num">{brl(calculo.iss)}</td></tr>
              <tr><td>Retenções federais</td><td className="num">{brl(calculo.retencoesFederais.total)}</td></tr>
              <tr><td>CBS</td><td className="num">{brl(calculo.ibsCbs.cbs)}</td></tr>
              <tr><td>IBS (UF + Município)</td><td className="num">{brl(calculo.ibsCbs.ibsTotal)}</td></tr>
              <tr className="total"><td>Valor líquido a receber</td><td className="num">{brl(calculo.valorLiquido)}</td></tr>
            </tbody>
          </table>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn" disabled={enviando}>{enviando ? "Enviando..." : "Emitir NFS-e (homologação)"}</button>
          </div>
        </div>
      </form>
    </>
  );
}
