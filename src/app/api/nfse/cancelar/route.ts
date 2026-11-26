import { NextResponse } from "next/server";
import { getFiscalProvider } from "@/lib/providers";

export async function POST(request: Request) {
  const { chaveAcesso, cnpjEmitente, motivo } = await request.json().catch(() => ({}));
  if (!chaveAcesso) return NextResponse.json({ erro: "chaveAcesso obrigatória" }, { status: 400 });
  const resp = await getFiscalProvider().cancelarNfse({ chaveAcesso, cnpjEmitente, motivo });
  return NextResponse.json(resp, { status: resp.status === "cancelada" ? 200 : 422 });
}
