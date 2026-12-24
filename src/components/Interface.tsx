import { Film } from "lucide-react";

export function CabecalhoSecao({
  titulo,
  descricao,
  acao,
}: {
  titulo: string;
  descricao?: string;
  acao?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5">
      <div>
        <h2 className="section-title">{titulo}</h2>
        {descricao && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{descricao}</p>}
      </div>
      {acao && <div className="shrink-0">{acao}</div>}
    </div>
  );
}

export function EstadoVazio({
  titulo,
  descricao,
  acao,
}: {
  titulo: string;
  descricao: string;
  acao?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <Film size={30} strokeWidth={1.3} aria-hidden="true" />
      <div>
        <h2 className="font-display text-base font-semibold text-ink">{titulo}</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed">{descricao}</p>
      </div>
      {acao}
    </div>
  );
}
