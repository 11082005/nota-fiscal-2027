import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import BotaoExemplo from "@/components/BotaoExemplo";

export const metadata: Metadata = {
  title: "Nota Fiscal 2027",
  description: "Emissão de NFS-e padrão nacional com IBS/CBS para pequenas empresas e condomínios",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="shell">
          <aside className="side">
            <div className="brand">Nota Fiscal 2027</div>
            <div className="brand-sub">NFS-e nacional · IBS/CBS</div>
            <nav className="nav">
              <Link href="/">Painel</Link>
              <Link href="/emitir">Emitir NFS-e</Link>
              <Link href="/notas">Notas emitidas</Link>
              <Link href="/recebidas">Notas recebidas</Link>
              <Link href="/clientes">Tomadores</Link>
              <Link href="/empresa">Minha empresa</Link>
            </nav>
          </aside>
          <main className="main">
            <div className="topbar"><BotaoExemplo /></div>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
