"use client";

import { useEffect, useId } from "react";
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
