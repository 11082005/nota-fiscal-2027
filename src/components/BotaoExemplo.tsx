"use client";
import { useEffect, useState } from "react";
import { EMPRESA_EXEMPLO, RECEBIDAS_EXEMPLO, TOMADORES_EXEMPLO } from "@/lib/exemplo";

export default function BotaoExemplo() {
  const [temEmpresa, setTemEmpresa] = useState(false);
  useEffect(() => {
    try { setTemEmpresa(!!localStorage.getItem("nf27:empresa")); } catch {}
  }, []);

  function criar() {
    if (temEmpresa && !window.confirm("Isso substitui a empresa, os tomadores e as notas atuais pelos dados de exemplo. Continuar?")) return;
    try {
      localStorage.setItem("nf27:empresa", JSON.stringify(EMPRESA_EXEMPLO));
      localStorage.setItem("nf27:tomadores", JSON.stringify(TOMADORES_EXEMPLO));
      localStorage.setItem("nf27:recebidas", JSON.stringify(RECEBIDAS_EXEMPLO));
      localStorage.setItem("nf27:notas", JSON.stringify([]));
    } catch {}
    window.location.href = "/emitir?exemplo=1";
  }

  return (
    <button className="btn" onClick={criar} title="Cria um condomínio, tomadores e uma nota recebida de exemplo">
      {temEmpresa ? "Recriar exemplo" : "Criar exemplo"}
    </button>
  );
}
