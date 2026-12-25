"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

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
  const gesto = useRef<{ x: number; y: number } | null>(null);

  function iniciarGesto(event: React.TouchEvent) {
    event.stopPropagation();
    if (window.innerWidth >= 640 || event.touches.length !== 1) return;
    const alvo = event.target as HTMLElement;
    if (alvo.closest("input, textarea, select")) return;
    gesto.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }

  function terminarGesto(event: React.TouchEvent) {
    event.stopPropagation();
    const inicio = gesto.current;
    gesto.current = null;
    if (!inicio || !event.changedTouches[0]) return;
    const deltaX = event.changedTouches[0].clientX - inicio.x;
    const deltaY = event.changedTouches[0].clientY - inicio.y;
    if (deltaX >= 72 && deltaX > Math.abs(deltaY) * 1.35) onClose();
  }

  useEffect(() => {
    if (!aberto) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function aoPressionar(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", aoPressionar);
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", aoPressionar);
    };
  }, [aberto, onClose]);

  if (!aberto) return null;
  const cinema = variante === "cinema";

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className={`modal-panel scrollbar-fina relative max-h-[94dvh] w-full overflow-y-auto border border-border bg-card pb-safe shadow-2xl sm:max-h-[92dvh] sm:pb-0 ${
          cinema
            ? "max-w-4xl overflow-hidden rounded-t-[28px] sm:rounded-[28px]"
            : "max-w-lg rounded-t-[26px] p-5 sm:rounded-[26px] sm:p-7"
        }`}
        onClick={(event) => event.stopPropagation()}
        onTouchStart={iniciarGesto}
        onTouchEnd={terminarGesto}
        onTouchCancel={() => { gesto.current = null; }}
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
}
