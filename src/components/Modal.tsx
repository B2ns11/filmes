"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type GestoModal = {
  x: number;
  y: number;
  deltaX: number;
  inicioTempo: number;
  ultimoX: number;
  ultimoTempo: number;
  velocidade: number;
  arrastando: boolean;
  finalizando: boolean;
};

type EstiloShell = {
  transform: string;
  transition: string;
  transformOrigin: string;
  willChange: string;
};

export default function Modal({
  aberto,
  onClose,
  titulo,
  children,
  variante = "padrao",
}: {
  aberto: boolean;
  onClose: () => void;
  titulo: string;
  children: React.ReactNode;
  variante?: "padrao" | "cinema";
}) {
  const tituloId = useId();
  const cinema = variante === "cinema";
  const backdropRef = useRef<HTMLDivElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);
  const gesto = useRef<GestoModal | null>(null);
  const frame = useRef<number | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const estiloShell = useRef<EstiloShell | null>(null);
  const bloquearCliqueAte = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  function obterShell() {
    return document.querySelector<HTMLElement>(".app-shell");
  }

  function restaurarShell() {
    const shell = obterShell();
    const estilo = estiloShell.current;
    if (shell && estilo) {
      shell.style.transform = estilo.transform;
      shell.style.transition = estilo.transition;
      shell.style.transformOrigin = estilo.transformOrigin;
      shell.style.willChange = estilo.willChange;
    }
    estiloShell.current = null;
  }

  function limparVisual() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    const painel = painelRef.current;
    if (painel) {
      for (const propriedade of ["transform", "transition", "border-radius", "box-shadow", "will-change"]) {
        painel.style.removeProperty(propriedade);
      }
    }
    backdropRef.current?.style.removeProperty("background-color");
    backdropRef.current?.style.removeProperty("transition");
    restaurarShell();
    gesto.current = null;
  }

  function prepararVisual() {
    const painel = painelRef.current;
    const backdrop = backdropRef.current;
    const shell = obterShell();
    if (!painel || !backdrop || !shell) return;

    if (!estiloShell.current) {
      estiloShell.current = {
        transform: shell.style.transform,
        transition: shell.style.transition,
        transformOrigin: shell.style.transformOrigin,
        willChange: shell.style.willChange,
      };
    }

    painel.style.animation = "none";
    painel.style.transition = "none";
    painel.style.willChange = "transform, border-radius, box-shadow";
    backdrop.style.animation = "none";
    backdrop.style.transition = "none";
    shell.style.transition = "none";
    shell.style.transformOrigin = "left center";
    shell.style.willChange = "transform";
    shell.style.transform = "translate3d(-32px, 0, 0) scale(0.94)";
  }

  function desenharGesto(deltaX: number) {
    const painel = painelRef.current;
    const backdrop = backdropRef.current;
    const shell = obterShell();
    if (!painel || !backdrop || !shell) return;

    const progresso = Math.min(1, Math.max(0, deltaX / window.innerWidth));
    const escala = 1 - progresso * 0.025;
    painel.style.transform = `translate3d(${deltaX}px, 0, 0) scale(${escala})`;
    painel.style.borderRadius = `${Math.min(30, progresso * 42)}px`;
    painel.style.boxShadow = progresso > 0.015 ? "-24px 0 70px rgba(0, 0, 0, 0.28)" : "none";
    backdrop.style.backgroundColor = `rgba(0, 0, 0, ${0.65 * (1 - progresso)})`;
    shell.style.transform = `translate3d(${-32 * (1 - progresso)}px, 0, 0) scale(${0.94 + progresso * 0.06})`;
  }

  function agendarDesenho() {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const atual = gesto.current;
      if (atual?.arrastando && !atual.finalizando) desenharGesto(atual.deltaX);
    });
  }

  function iniciarGesto(event: React.TouchEvent) {
    event.stopPropagation();
    if (window.innerWidth >= 640 || event.touches.length !== 1) return;
    const alvo = event.target as HTMLElement;
    if (alvo.closest("input, textarea, select")) return;
    const toque = event.touches[0];
    if (cinema && toque.clientX > 32) return;

    gesto.current = {
      x: toque.clientX,
      y: toque.clientY,
      deltaX: 0,
      inicioTempo: performance.now(),
      ultimoX: toque.clientX,
      ultimoTempo: performance.now(),
      velocidade: 0,
      arrastando: false,
      finalizando: false,
    };
  }

  function moverGesto(event: TouchEvent) {
    const atual = gesto.current;
    if (!cinema || !atual || atual.finalizando || event.touches.length !== 1) return;
    const toque = event.touches[0];
    const brutoX = toque.clientX - atual.x;
    const deltaY = toque.clientY - atual.y;

    if (!atual.arrastando) {
      if (Math.abs(deltaY) > 12 && Math.abs(deltaY) > Math.abs(brutoX)) {
        gesto.current = null;
        return;
      }
      if (brutoX < 8 || brutoX <= Math.abs(deltaY) * 1.15) return;
      atual.arrastando = true;
      prepararVisual();
    }

    if (event.cancelable) event.preventDefault();
    const agora = performance.now();
    const decorrido = Math.max(8, agora - atual.ultimoTempo);
    const velocidadeInstantanea = (toque.clientX - atual.ultimoX) / decorrido;
    atual.velocidade = atual.velocidade * 0.65 + velocidadeInstantanea * 0.35;
    atual.ultimoX = toque.clientX;
    atual.ultimoTempo = agora;
    atual.deltaX = Math.max(0, brutoX);
    agendarDesenho();
  }

  function finalizarGesto(voltar: boolean) {
    const atual = gesto.current;
    if (!atual?.arrastando) {
      gesto.current = null;
      return;
    }
    if (atual.finalizando) return;
    atual.finalizando = true;
    bloquearCliqueAte.current = Date.now() + 420;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    if (temporizador.current) clearTimeout(temporizador.current);

    const painel = painelRef.current;
    const backdrop = backdropRef.current;
    const shell = obterShell();
    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duracao = reduzirMovimento ? 0 : voltar ? 300 : 340;
    const curva = "cubic-bezier(0.22, 1, 0.36, 1)";

    if (painel) {
      painel.style.transition = `transform ${duracao}ms ${curva}, border-radius ${duracao}ms ease, box-shadow ${duracao}ms ease`;
    }
    if (backdrop) backdrop.style.transition = `background-color ${duracao}ms ease`;
    if (shell) shell.style.transition = `transform ${duracao}ms ${curva}`;

    if (voltar) {
      if (painel) {
        painel.style.transform = `translate3d(${window.innerWidth + 24}px, 0, 0) scale(0.975)`;
        painel.style.borderRadius = "30px";
      }
      if (backdrop) backdrop.style.backgroundColor = "rgba(0, 0, 0, 0)";
      if (shell) shell.style.transform = "translate3d(0, 0, 0) scale(1)";
      temporizador.current = setTimeout(() => onCloseRef.current(), reduzirMovimento ? 0 : 270);
      return;
    }

    if (painel) {
      painel.style.transform = "translate3d(0, 0, 0) scale(1)";
      painel.style.borderRadius = "0";
      painel.style.boxShadow = "none";
    }
    if (backdrop) backdrop.style.backgroundColor = "rgba(0, 0, 0, 0.65)";
    if (shell) shell.style.transform = "translate3d(-32px, 0, 0) scale(0.94)";
    temporizador.current = setTimeout(limparVisual, reduzirMovimento ? 0 : 350);
  }

  function terminarGesto(event: React.TouchEvent) {
    event.stopPropagation();
    const atual = gesto.current;
    if (!atual || atual.finalizando) return;
    const toque = event.changedTouches[0];
    if (toque) atual.deltaX = Math.max(0, toque.clientX - atual.x);
    const deltaY = toque ? toque.clientY - atual.y : 0;
    gesto.current = null;

    if (!atual.arrastando) {
      if (!cinema && atual.deltaX >= 72 && atual.deltaX > Math.abs(deltaY) * 1.35) {
        onCloseRef.current();
      }
      return;
    }

    gesto.current = atual;
    const limite = Math.min(120, window.innerWidth * 0.3);
    const velocidadeMedia = atual.deltaX / Math.max(16, performance.now() - atual.inicioTempo);
    const gestoRapido = Math.max(atual.velocidade, velocidadeMedia) > 0.55 && atual.deltaX > 48;
    finalizarGesto(atual.deltaX >= limite || gestoRapido);
  }

  useEffect(() => {
    if (!aberto) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const painel = painelRef.current;

    function aoPressionar(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current();
    }
    function aoMover(event: TouchEvent) {
      moverGesto(event);
    }

    window.addEventListener("keydown", aoPressionar);
    painel?.addEventListener("touchmove", aoMover, { passive: false });
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", aoPressionar);
      painel?.removeEventListener("touchmove", aoMover);
      if (temporizador.current) clearTimeout(temporizador.current);
      limparVisual();
    };
  }, [aberto, cinema]);

  if (!aberto) return null;

  const conteudo = (
    <div
      ref={backdropRef}
      className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        ref={painelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className={`modal-panel scrollbar-fina relative max-h-[94dvh] w-full overflow-y-auto border border-border bg-card pb-safe shadow-2xl sm:max-h-[92dvh] sm:pb-0 ${
          cinema
            ? "h-dvh max-h-dvh max-w-4xl overflow-x-hidden rounded-none sm:h-auto sm:rounded-[28px]"
            : "max-w-lg rounded-t-[26px] p-5 sm:rounded-[26px] sm:p-7"
        }`}
        onClick={(event) => event.stopPropagation()}
        onClickCapture={(event) => {
          if (Date.now() < bloquearCliqueAte.current) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onTouchStart={iniciarGesto}
        onTouchEnd={terminarGesto}
        onTouchCancel={() => finalizarGesto(false)}
      >
        {cinema ? (
          <>
            <h2 id={tituloId} className="sr-only">{titulo}</h2>
            <button
              onClick={onClose}
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-xl"
              aria-label="Fechar"
            >
              <X size={19} />
            </button>
            {children}
          </>
        ) : (
          <>
            <div className="mb-2 flex justify-center sm:hidden">
              <span className="h-1 w-10 rounded-full bg-border" />
            </div>
            <div className="mb-5 mt-2 flex items-center justify-between gap-4 sm:mt-0">
              <h2 id={tituloId} className="font-display text-xl font-semibold">{titulo}</h2>
              <button onClick={onClose} className="btn-icon h-10 min-h-10 w-10" aria-label="Fechar">
                <X size={18} />
              </button>
            </div>
            {children}
          </>
        )}
      </div>
    </div>
  );

  return cinema && typeof document !== "undefined" ? createPortal(conteudo, document.body) : conteudo;
}
