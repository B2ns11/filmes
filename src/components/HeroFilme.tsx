"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Pause, Play, Star } from "lucide-react";
import type { Filme } from "@/lib/types";
import { media } from "@/lib/types";

const INTERVALO_ROTACAO = 8000;

export default function HeroFilme({
  filmes,
  eyebrow,
  onOpen,
  acao,
}: {
  filmes: Filme[];
  eyebrow: string;
  onOpen: (filme: Filme) => void;
  acao?: (filme: Filme) => React.ReactNode;
}) {
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [interagindo, setInteragindo] = useState(false);
  const [reduzirMovimento, setReduzirMovimento] = useState(false);
  const quantidade = filmes.length;

  const escolherAleatorio = useCallback(() => {
    if (quantidade < 2) return;
    setIndice((atual) => {
      const sorteado = Math.floor(Math.random() * (quantidade - 1));
      return sorteado >= atual ? sorteado + 1 : sorteado;
    });
  }, [quantidade]);

  useEffect(() => {
    if (quantidade > 1) setIndice(Math.floor(Math.random() * quantidade));
  }, [quantidade]);

  useEffect(() => {
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    const atualizar = () => setReduzirMovimento(consulta.matches);
    atualizar();
    consulta.addEventListener("change", atualizar);
    return () => consulta.removeEventListener("change", atualizar);
  }, []);

  useEffect(() => {
    if (quantidade < 2 || pausado || interagindo || reduzirMovimento) return;
    const temporizador = window.setInterval(() => {
      if (!document.hidden) escolherAleatorio();
    }, INTERVALO_ROTACAO);
    return () => window.clearInterval(temporizador);
  }, [escolherAleatorio, interagindo, pausado, quantidade, reduzirMovimento]);

  if (!quantidade) return null;

  return (
    <section
      className="hero-cinema"
      aria-roledescription="carrossel"
      aria-label="Destaques do Nosso Cinema"
      onMouseEnter={() => setInteragindo(true)}
      onMouseLeave={() => setInteragindo(false)}
      onFocusCapture={() => setInteragindo(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteragindo(false);
      }}
    >
      {filmes.map((filme, posicao) => {
        const ativo = posicao === indice;
        const nota = filme.status === "assistido" ? media(filme) : null;
        const metadados = [filme.ano, filme.categoria, filme.genero, filme.plataforma]
          .filter(Boolean)
          .join("  ·  ");

        return (
          <div
            key={filme.id}
            className="hero-slide"
            data-active={ativo}
            inert={!ativo}
            aria-hidden={!ativo}
            role="group"
            aria-roledescription="slide"
            aria-label={`${posicao + 1} de ${quantidade}: ${filme.titulo}`}
          >
            {filme.banner_url && (
              // O catálogo usa URLs externas e imagens em base64 enviadas pelo usuário.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={filme.banner_url} alt="" className="hero-backdrop" aria-hidden="true" />
            )}
            <div className="hero-content">
              <p className="eyebrow mb-3 text-white/65">{eyebrow}</p>
              <h2 className="max-w-[14ch] text-[clamp(2.2rem,6vw,5.4rem)] font-semibold leading-[0.98] text-white">
                {filme.titulo}
              </h2>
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
                  tabIndex={ativo ? 0 : -1}
                  onClick={() => onOpen(filme)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Play size={16} fill="currentColor" /> Ver detalhes
                </button>
                {acao?.(filme)}
                {filme.link_streaming && (
                  <a
                    href={filme.link_streaming}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={ativo ? 0 : -1}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
                  >
                    Assistir agora <ArrowUpRight size={16} />
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {quantidade > 1 && (
        <div className="hero-controls">
          <span className="text-[10px] font-semibold tabular-nums text-white/75">
            {String(indice + 1).padStart(2, "0")} / {String(quantidade).padStart(2, "0")}
          </span>
          <span className="flex items-center gap-1" aria-hidden="true">
            {filmes.map((filme, posicao) => (
              <span
                key={filme.id}
                className="h-0.5 rounded-full bg-white transition-all duration-500"
                style={{ width: posicao === indice ? 12 : 4, opacity: posicao === indice ? 0.95 : 0.3 }}
              />
            ))}
          </span>
          {!reduzirMovimento && (
            <button
              type="button"
              onClick={() => setPausado((atual) => !atual)}
              className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
              aria-label={pausado ? "Retomar rotação dos destaques" : "Pausar rotação dos destaques"}
              aria-pressed={pausado}
            >
              {pausado ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
