import { NextResponse } from "next/server";
import { calcularTributos } from "@/lib/tax";

export async function POST(request: Request) {
  const { dados, emitente } = await request.json().catch(() => ({}));
  if (!dados || !emitente) return NextResponse.json({ erro: "dados e emitente obrigatórios" }, { status: 400 });
  return NextResponse.json(calcularTributos(dados, emitente));
}
