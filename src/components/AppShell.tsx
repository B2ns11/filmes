"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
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

type PaginaAnterior = {
  html: string;
  scrollY: number;
  nivel: number;
  anterior: PaginaAnterior | null;
};

type GestoNavegacao = {
  x: number;
  y: number;
  deltaX: number;
  inicioTempo: number;
  ultimoX: number;
  ultimoTempo: number;
  velocidade: number;
  arrastando: boolean;
  finalizando: boolean;
  voltando: boolean;
};

// Mantém uma trilha visual das páginas durante a navegação interna. O clone é
// somente leitura e serve de cenário enquanto a página atual acompanha o dedo.
let ultimaPagina: PaginaAnterior | null = null;
const ABAS_PRINCIPAIS = new Set(LINKS.map((link) => link.href));
const posicoesAbas = new Map<string, number>();

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { usuario, carregado, sair } = useUsuario();
  const router = useRouter();
  const pathname = usePathname();
  const shellRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewContentRef = useRef<HTMLDivElement>(null);
  const paginaAnterior = useRef<PaginaAnterior | null>(ultimaPagina);
  const gestoNavegacao = useRef<GestoNavegacao | null>(null);
  const scrollAtual = useRef(0);
  const frame = useRef<number | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overflowAnterior = useRef("");
  const overflowCapturado = useRef(false);
  const bloquearCliqueAte = useRef(0);
  const voltouComHistorico = useRef(false);
  const snapshotRegistrado = useRef(false);

  function restaurarOverflow() {
    if (!overflowCapturado.current) return;
    document.body.style.overflow = overflowAnterior.current;
    overflowCapturado.current = false;
  }

  function limparVisualDoGesto() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    const shell = shellRef.current;
    if (shell) {
      shell.classList.remove("swipe-back-current");
      for (const propriedade of ["transform", "transition", "border-radius", "overflow", "box-shadow"]) {
        shell.style.removeProperty(propriedade);
      }
    }
    if (previewRef.current) previewRef.current.style.opacity = "0";
    if (previewContentRef.current) {
      previewContentRef.current.innerHTML = "";
      previewContentRef.current.removeAttribute("style");
    }
    gestoNavegacao.current = null;
    restaurarOverflow();
  }

  function prepararVisualDoGesto() {
    const shell = shellRef.current;
    const preview = previewRef.current;
    const conteudo = previewContentRef.current;
    if (!shell || !preview || !conteudo) return;

    overflowAnterior.current = document.body.style.overflow;
    overflowCapturado.current = true;
    document.body.style.overflow = "hidden";

    const anterior = paginaAnterior.current;
    conteudo.innerHTML = "";
    if (anterior) {
      conteudo.innerHTML = anterior.html;
      const clone = conteudo.firstElementChild as HTMLElement | null;
      if (clone) {
        clone.classList.remove("swipe-back-current");
        clone.removeAttribute("style");
        clone.setAttribute("aria-hidden", "true");
        clone.style.transform = `translate3d(0, ${-anterior.scrollY}px, 0)`;
        clone.querySelectorAll("script").forEach((script) => script.remove());
      }
    }

    preview.style.opacity = "1";
    conteudo.style.opacity = "0.55";
    conteudo.style.transform = "translate3d(-32px, 0, 0) scale(0.94)";
    shell.classList.add("swipe-back-current");
    shell.style.transition = "none";
  }

  function desenharGesto(deltaX: number) {
    const shell = shellRef.current;
    const conteudo = previewContentRef.current;
    if (!shell || !conteudo) return;
    const progresso = Math.min(1, Math.max(0, deltaX / window.innerWidth));
    const escala = 1 - progresso * 0.025;
    shell.style.transform = `translate3d(${deltaX}px, 0, 0) scale(${escala})`;
    shell.style.borderRadius = `${Math.min(30, progresso * 42)}px`;
    shell.style.overflow = "hidden";
    shell.style.boxShadow = progresso > 0.015 ? "-24px 0 70px rgba(0, 0, 0, 0.28)" : "none";
    conteudo.style.opacity = String(0.55 + progresso * 0.45);
    conteudo.style.transform = `translate3d(${-32 * (1 - progresso)}px, 0, 0) scale(${0.94 + progresso * 0.06})`;
  }

  function agendarDesenho() {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const gesto = gestoNavegacao.current;
      if (gesto?.arrastando && !gesto.finalizando) desenharGesto(gesto.deltaX);
    });
  }

  function iniciarGestoNavegacao(event: React.TouchEvent) {
    if (gestoNavegacao.current?.finalizando) return;
    if (event.touches.length !== 1 || event.touches[0].clientX > 28) return;
    const alvo = event.target as HTMLElement;
    if (alvo.closest('[role="dialog"]') || document.querySelector('[role="dialog"]')) return;
    const navegador = window.navigator as Navigator & { standalone?: boolean };
    const instalado = window.matchMedia("(display-mode: standalone)").matches || navegador.standalone === true;
    if (!instalado) return;
    const toque = event.touches[0];
    gestoNavegacao.current = {
      x: toque.clientX,
      y: toque.clientY,
      deltaX: 0,
      inicioTempo: performance.now(),
      ultimoX: toque.clientX,
      ultimoTempo: performance.now(),
      velocidade: 0,
      arrastando: false,
      finalizando: false,
      voltando: false,
    };
  }

  function moverGestoNavegacao(event: React.TouchEvent) {
    const gesto = gestoNavegacao.current;
    if (!gesto || gesto.finalizando || event.touches.length !== 1) return;
    const toque = event.touches[0];
    const brutoX = toque.clientX - gesto.x;
    const deltaY = toque.clientY - gesto.y;

    if (!gesto.arrastando) {
      if (Math.abs(deltaY) > 12 && Math.abs(deltaY) > Math.abs(brutoX)) {
        gestoNavegacao.current = null;
        return;
      }
      if (brutoX < 8 || brutoX <= Math.abs(deltaY) * 1.15) return;
      gesto.arrastando = true;
      prepararVisualDoGesto();
    }

    if (event.cancelable) event.preventDefault();
    const agora = performance.now();
    const decorrido = Math.max(8, agora - gesto.ultimoTempo);
    const velocidadeInstantanea = (toque.clientX - gesto.ultimoX) / decorrido;
    gesto.velocidade = gesto.velocidade * 0.65 + velocidadeInstantanea * 0.35;
    gesto.ultimoX = toque.clientX;
    gesto.ultimoTempo = agora;
    gesto.deltaX = Math.max(0, brutoX);
    agendarDesenho();
  }

  function voltarPagina() {
    if (window.history.length > 1) router.back();
    else if (pathname?.startsWith("/projeto/")) router.push("/projetos");
    else if (pathname !== "/assistidos") router.push("/assistidos");
  }

  function salvarPaginaAtual(
    no: HTMLDivElement | null = shellRef.current,
    anterior: PaginaAnterior | null = paginaAnterior.current
  ) {
    if (!no) return;
    const clone = no.cloneNode(true) as HTMLElement;
    clone.classList.remove("swipe-back-current");
    clone.removeAttribute("style");
    clone.querySelectorAll("script").forEach((script) => script.remove());
    const nivel = (anterior?.nivel ?? 0) + 1;
    ultimaPagina = {
      html: clone.outerHTML,
      scrollY: scrollAtual.current,
      nivel,
      anterior: nivel > 10 ? null : anterior,
    };
  }

  function registrarNavegacaoPorLink(event: React.MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");
    if (!link || link.target || link.download || link.origin !== window.location.origin) return;
    voltouComHistorico.current = false;
    salvarPaginaAtual();
    snapshotRegistrado.current = true;
  }

  function finalizarGestoNavegacao(voltar: boolean) {
    const gesto = gestoNavegacao.current;
    if (!gesto?.arrastando) {
      gestoNavegacao.current = null;
      return;
    }
    if (gesto.finalizando) return;
    gesto.finalizando = true;
    gesto.voltando = voltar;
    bloquearCliqueAte.current = Date.now() + 420;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    if (temporizador.current) clearTimeout(temporizador.current);

    const shell = shellRef.current;
    const conteudo = previewContentRef.current;
    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duracao = reduzirMovimento ? 0 : voltar ? 300 : 340;
    if (shell) shell.style.transition = `transform ${duracao}ms cubic-bezier(0.22, 1, 0.36, 1), border-radius ${duracao}ms ease, box-shadow ${duracao}ms ease`;
    if (conteudo) conteudo.style.transition = `transform ${duracao}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${duracao}ms ease`;

    if (voltar) {
      if (shell) {
        shell.style.transform = `translate3d(${window.innerWidth + 24}px, 0, 0) scale(0.975)`;
        shell.style.borderRadius = "30px";
      }
      if (conteudo) {
        conteudo.style.opacity = "1";
        conteudo.style.transform = "translate3d(0, 0, 0) scale(1)";
      }
      temporizador.current = setTimeout(voltarPagina, reduzirMovimento ? 0 : 270);
      return;
    }

    if (shell) {
      shell.style.transform = "translate3d(0, 0, 0) scale(1)";
      shell.style.borderRadius = "0";
      shell.style.boxShadow = "none";
    }
    if (conteudo) {
      conteudo.style.opacity = "0.55";
      conteudo.style.transform = "translate3d(-32px, 0, 0) scale(0.94)";
    }
    temporizador.current = setTimeout(limparVisualDoGesto, reduzirMovimento ? 0 : 350);
  }

  function terminarGestoNavegacao(event: React.TouchEvent) {
    const gesto = gestoNavegacao.current;
    if (!gesto || gesto.finalizando) return;
    if (!gesto.arrastando) {
      gestoNavegacao.current = null;
      return;
    }
    const toque = event.changedTouches[0];
    if (toque) gesto.deltaX = Math.max(0, toque.clientX - gesto.x);
    const limite = Math.min(120, window.innerWidth * 0.3);
    const velocidadeMedia = gesto.deltaX / Math.max(16, performance.now() - gesto.inicioTempo);
    const gestoRapido = Math.max(gesto.velocidade, velocidadeMedia) > 0.55 && gesto.deltaX > 48;
    finalizarGestoNavegacao(gesto.deltaX >= limite || gestoRapido);
  }

  useEffect(() => {
    paginaAnterior.current = ultimaPagina;
    const anterior = paginaAnterior.current;
    const no = shellRef.current;
    voltouComHistorico.current = false;
    snapshotRegistrado.current = false;
    scrollAtual.current = window.scrollY;

    const abaAtual = no && pathname && ABAS_PRINCIPAIS.has(pathname) ? pathname : null;
    const posicaoSalva = abaAtual ? posicoesAbas.get(abaAtual) : undefined;
    const frameRestauracao = posicaoSalva !== undefined
      ? requestAnimationFrame(() => {
          window.scrollTo(0, posicaoSalva);
          scrollAtual.current = posicaoSalva;
        })
      : null;

    function aoRolar() {
      scrollAtual.current = window.scrollY;
    }
    function aoMudarHistorico() {
      voltouComHistorico.current = true;
    }
    function aoMover(toque: TouchEvent) {
      moverGestoNavegacao(toque as unknown as React.TouchEvent);
    }
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("popstate", aoMudarHistorico);
    // O React registra touchmove como passivo; o listener nativo permite
    // bloquear somente o arraste horizontal já reconhecido, inclusive no iOS.
    no?.addEventListener("touchmove", aoMover, { passive: false });

    return () => {
      if (abaAtual) posicoesAbas.set(abaAtual, scrollAtual.current);
      if (frameRestauracao !== null) cancelAnimationFrame(frameRestauracao);
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("popstate", aoMudarHistorico);
      no?.removeEventListener("touchmove", aoMover);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      if (temporizador.current) clearTimeout(temporizador.current);
      restaurarOverflow();

      if (voltouComHistorico.current || gestoNavegacao.current?.voltando) {
        ultimaPagina = anterior?.anterior ?? null;
        return;
      }
      if (!snapshotRegistrado.current) salvarPaginaAtual(no, anterior);
    };
  }, [pathname, carregado, usuario]);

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
    if (carregado && !usuario) {
      posicoesAbas.clear();
      ultimaPagina = null;
      router.replace("/");
    }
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
      <div ref={previewRef} className="swipe-back-preview" aria-hidden="true">
        <div className="swipe-back-fallback">
          <ChevronLeft size={30} strokeWidth={1.7} />
          <span>Voltar</span>
        </div>
        <div ref={previewContentRef} className="swipe-back-preview-content" />
      </div>
      <div
        ref={shellRef}
        className="app-shell min-h-dvh bg-surface text-ink"
        onTouchStart={iniciarGestoNavegacao}
        onTouchEnd={terminarGestoNavegacao}
        onTouchCancel={() => finalizarGestoNavegacao(false)}
        onClickCapture={(event) => {
          if (Date.now() < bloquearCliqueAte.current) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          registrarNavegacaoPorLink(event);
        }}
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
                scroll={false}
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
