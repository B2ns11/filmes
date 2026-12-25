"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  CheckCircle2,
  Folder,
  ListVideo,
  UserRound,
} from "lucide-react";
import LogoNossoCinema from "./LogoNossoCinema";
import { useUsuario } from "@/lib/useUsuario";
import { NOME_USUARIO } from "@/lib/types";

const LINKS = [
  { href: "/assistidos", label: "Assistidos", icon: CheckCircle2 },
  { href: "/assistir", label: "Assistir", icon: ListVideo },
  { href: "/projetos", label: "Coleções", icon: Folder },
  { href: "/perfil", label: "Perfil", icon: UserRound },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { usuario, carregado, sair } = useUsuario();
  const router = useRouter();
  const pathname = usePathname();
  const gestoNavegacao = useRef<{ x: number; y: number } | null>(null);

  function iniciarGestoNavegacao(event: React.TouchEvent) {
    if (event.touches.length !== 1 || event.touches[0].clientX > 28) return;
    const alvo = event.target as HTMLElement;
    if (alvo.closest('[role="dialog"]')) return;
    const navegador = window.navigator as Navigator & { standalone?: boolean };
    const instalado = window.matchMedia("(display-mode: standalone)").matches || navegador.standalone === true;
    if (!instalado) return;
    gestoNavegacao.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }

  function terminarGestoNavegacao(event: React.TouchEvent) {
    const inicio = gestoNavegacao.current;
    gestoNavegacao.current = null;
    if (!inicio || !event.changedTouches[0]) return;
    const deltaX = event.changedTouches[0].clientX - inicio.x;
    const deltaY = event.changedTouches[0].clientY - inicio.y;
    if (deltaX < 68 || deltaX <= Math.abs(deltaY) * 1.4) return;

    if (window.history.length > 1) router.back();
    else if (pathname?.startsWith("/projeto/")) router.push("/projetos");
    else if (pathname !== "/assistidos") router.push("/assistidos");
  }

  useEffect(() => {
    if (usuario) {
      const corDeFundo = usuario === "brunno" ? "#080808" : "#f2f4f5";
      document.documentElement.dataset.user = usuario;
      document.documentElement.style.backgroundColor = corDeFundo;
    }
    return () => {
      delete document.documentElement.dataset.user;
      document.documentElement.style.backgroundColor = "#080808";
    };
  }, [usuario]);

  useEffect(() => {
    if (carregado && !usuario) router.replace("/");
  }, [carregado, usuario, router]);

  if (!carregado || !usuario) {
    return (
      <>
        <meta name="theme-color" content="#080808" />
        <div className="flex min-h-dvh items-center justify-center bg-[#080808] text-white/60">
          <span className="loading-ring" aria-label="Carregando" />
        </div>
      </>
    );
  }

  return (
    <>
      <meta name="theme-color" content={usuario === "brunno" ? "#080808" : "#f2f4f5"} />
      <div
        className="min-h-dvh bg-surface text-ink"
        onTouchStart={iniciarGestoNavegacao}
        onTouchEnd={terminarGestoNavegacao}
        onTouchCancel={() => { gestoNavegacao.current = null; }}
      >
        <header className="app-header sticky top-0 z-30 pt-safe">
          <div className="mx-auto flex h-[52px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
            <Link href="/assistidos" aria-label="Nosso Cinema — início">
              <LogoNossoCinema />
            </Link>

            <button
              onClick={sair}
              className="flex min-h-10 items-center gap-2 rounded-full border border-border px-3 text-xs font-medium text-muted transition-colors hover:text-ink sm:px-4"
              aria-label={`Entrar com outro perfil. Perfil atual: ${NOME_USUARIO[usuario]}`}
            >
              <span className="text-ink">{NOME_USUARIO[usuario]}</span>
              <ArrowLeftRight size={14} />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 pb-36 pt-4 sm:px-6 sm:pt-6 lg:px-10 lg:pb-40">
          {children}
        </main>

        <nav
          className="bottom-glass fixed bottom-[max(0.85rem,env(safe-area-inset-bottom))] left-1/2 z-40 grid w-[calc(100%-1.5rem)] max-w-[440px] -translate-x-1/2 grid-cols-4 rounded-[28px] p-1.5"
          aria-label="Navegação principal"
        >
          {LINKS.map((link) => {
            const ativo = pathname === link.href || pathname?.startsWith(`${link.href}/`) ||
              (link.href === "/projetos" && pathname?.startsWith("/projeto/"));
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={ativo ? "page" : undefined}
                className="relative flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-[22px] text-[10px] font-semibold transition-all duration-200"
                style={{
                  color: ativo ? "var(--ink)" : "var(--muted)",
                  background: ativo ? "var(--nav-active)" : "transparent",
                }}
              >
                <Icon size={20} strokeWidth={ativo ? 2.2 : 1.7} aria-hidden="true" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
