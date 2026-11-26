"use client";
import { useCallback, useEffect, useState } from "react";
import type { Empresa, NotaEmitida, NotaRecebida, Tomador } from "./types";

/**
 * Persistência local (navegador) para o MVP. A troca para Supabase/Postgres
 * deve acontecer aqui, mantendo a mesma interface dos hooks.
 */
function useLocal<T>(key: string, inicial: T) {
  const [valor, setValor] = useState<T>(inicial);
  const [carregado, setCarregado] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValor(JSON.parse(raw));
    } catch {}
    setCarregado(true);
  }, [key]);
  const salvar = useCallback(
    (v: T | ((ant: T) => T)) => {
      setValor((ant) => {
        const novo = typeof v === "function" ? (v as (a: T) => T)(ant) : v;
        try {
          localStorage.setItem(key, JSON.stringify(novo));
        } catch {}
        return novo;
      });
    },
    [key],
  );
  return [valor, salvar, carregado] as const;
}

export const useEmpresa = () => useLocal<Empresa | null>("nf27:empresa", null);
export const useTomadores = () => useLocal<Tomador[]>("nf27:tomadores", []);
export const useNotas = () => useLocal<NotaEmitida[]>("nf27:notas", []);
export const useRecebidas = () => useLocal<NotaRecebida[]>("nf27:recebidas", []);

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random());
