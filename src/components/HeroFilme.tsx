"use client";

import { ArrowUpRight, Play, Star } from "lucide-react";
import type { Filme } from "@/lib/types";
import { media } from "@/lib/types";

export default function HeroFilme({
  filme,
  eyebrow,
  onOpen,
  acao,
}: {
  filme: Filme;
  eyebrow: string;
  onOpen: () => void;
  acao?: React.ReactNode;
}) {
  const nota = filme.status === "assistido" ? media(filme) : null;
  const metadados = [filme.ano, filme.categoria, filme.genero, filme.plataforma]
    .filter(Boolean)
    .join("  ·  ");

  return (
    <section className="hero-cinema" aria-label={`Destaque: ${filme.titulo}`}>
      {filme.banner_url && (
        // O catálogo usa URLs externas e imagens em base64 enviadas pelo usuário.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={filme.banner_url} alt="" className="hero-backdrop" aria-hidden="true" />
      )}
      <div className="hero-content">
        <p className="eyebrow mb-3 text-white/65">{eyebrow}</p>
        <h1 className="max-w-[14ch] text-[clamp(2.2rem,6vw,5.4rem)] font-semibold leading-[0.98] text-white">
          {filme.titulo}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-white/70 sm:text-sm">
          {nota !== null && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Star size={14} fill="currentColor" /> {nota.toFixed(1)}
            </span>
          )}
          <span className="max-w-full leading-relaxed">{metadados}</span>
        </div>
        {filme.sinopse && (
          <p className="mt-4 line-clamp-2 max-w-xl text-sm leading-relaxed text-white/65 sm:text-[15px]">
            {filme.sinopse}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <Play size={16} fill="currentColor" /> Ver detalhes
          </button>
          {acao}
          {filme.link_streaming && (
            <a
              href={filme.link_streaming}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
            >
              Assistir agora <ArrowUpRight size={16} />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
