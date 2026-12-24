import { Sparkles, Star } from "lucide-react";
import type { Filme } from "@/lib/types";
import { media, PRIORIDADES } from "@/lib/types";
import PosterFilme from "./PosterFilme";

export default function FilmeCard({
  filme,
  onOpen,
  rodape,
}: {
  filme: Filme;
  onOpen: () => void;
  rodape?: React.ReactNode;
}) {
  const notaMedia = filme.status === "assistido" ? media(filme) : null;
  const metadados = [filme.ano, filme.genero?.split(",")[0], filme.plataforma]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="movie-card">
      <button type="button" onClick={onOpen} className="block w-full text-left" aria-label={`Abrir ${filme.titulo}`}>
        <div className="relative">
          <PosterFilme url={filme.banner_url} titulo={filme.titulo} />
          {notaMedia !== null && (
            <span className="poster-score"><Star size={12} fill="currentColor" />{notaMedia.toFixed(1)}</span>
          )}
          {filme.prioridade && (
            <span
              className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[9px] font-bold text-white backdrop-blur-md"
              style={{ boxShadow: `inset 3px 0 0 ${PRIORIDADES[filme.prioridade].cor}` }}
            >
              {PRIORIDADES[filme.prioridade].label}
            </span>
          )}
        </div>
        <div className="px-0.5 pt-3">
          <h3 className="line-clamp-2 text-[13px] font-semibold leading-[1.35] tracking-[-0.025em] sm:text-sm">
            {filme.titulo}
          </h3>
          <p className="mt-1 truncate text-[11px] text-muted sm:text-xs">{metadados || filme.categoria}</p>
        </div>
      </button>

      {filme.origem === "ia" && filme.motivo_ia && (
        <p className="mx-0.5 mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
          <Sparkles size={13} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          <span className="line-clamp-3">{filme.motivo_ia}</span>
        </p>
      )}
      {rodape && <div className="mt-3 px-0.5">{rodape}</div>}
    </article>
  );
}
