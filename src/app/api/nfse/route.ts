import { NextResponse } from "next/server";
import { getFiscalProvider } from "@/lib/providers";
import { calcularTributos } from "@/lib/tax";
import { gerarXmlDps } from "@/lib/xml";
import type { DadosEmissao, Empresa, NotaEmitida } from "@/lib/types";

export async function POST(request: Request) {
  let body: { emitente: Empresa; dados: DadosEmissao; numeroDps: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }
  const { emitente, dados, numeroDps } = body;
  if (!emitente || !dados || !numeroDps) return NextResponse.json({ erro: "Campos obrigatórios ausentes" }, { status: 400 });

  const provider = getFiscalProvider();
  const calculo = calcularTributos(dados, emitente);
  const xmlDps = gerarXmlDps(emitente, dados, calculo, numeroDps, provider.ambiente);
  const resp = await provider.emitirNfse({ emitente, dados, calculo, numeroDps, xmlDps });

  const nota: NotaEmitida = {
    id: crypto.randomUUID(),
    numeroDps,
    serie: emitente.serieDps,
    numeroNfse: resp.numeroNfse,
    chaveAcesso: resp.chaveAcesso,
    status: resp.status,
    ambiente: provider.ambiente,
    provedor: provider.nome,
    emitidaEm: new Date().toISOString(),
    dados,
    emitente,
    calculo,
    xmlDps,
    mensagem: resp.mensagem,
  };
  return NextResponse.json(nota, { status: resp.status === "rejeitada" ? 422 : 200 });
}
