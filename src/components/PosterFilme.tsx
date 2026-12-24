import { Film } from "lucide-react";

export default function PosterFilme({
  url,
  titulo,
  ano,
}: {
  url: string | null;
  titulo: string;
  ano?: number | null;
}) {
  return (
    <div className="movie-poster-wrap">
      {url ? (
        // Pôsteres externos do TMDB ou imagens enviadas pelo usuário.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`Pôster de ${titulo}`} className="movie-poster" loading="lazy" />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[var(--accent-soft)] p-4 text-center text-[var(--accent-2)]">
          <Film size={30} strokeWidth={1.4} aria-hidden="true" />
          <span className="font-display text-xs font-medium leading-snug">{titulo}</span>
        </div>
      )}
      {ano && (
        <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/55 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-md">
          {ano}
        </span>
      )}
    </div>
  );
}
