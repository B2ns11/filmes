"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, Star } from "lucide-react";
import Modal from "./Modal";
import PosterFilme from "./PosterFilme";
import { api } from "@/lib/api";
import { NOME_USUARIO, type Filme, type Usuario } from "@/lib/types";

export default function AvaliacoesPendentes({
  filmes,
  usuario,
  onAtualizado,
}: {
  filmes: Filme[];
  usuario: Usuario;
  onAtualizado: () => Promise<void>;
}) {
  const [selecionado, setSelecionado] = useState<Filme | null>(null);
  const [nota, setNota] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const pendentes = useMemo(
    () => filmes
      .filter((filme) => usuario === "brunno" ? filme.nota_brunno === null : filme.nota_paloma === null)
      .sort((a, b) => new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime()),
    [filmes, usuario]
  );
  const avaliados = filmes.length - pendentes.length;
  const progresso = filmes.length ? Math.round((avaliados / filmes.length) * 100) : 0;
  const outroPerfil = usuario === "brunno" ? "paloma" : "brunno";

  useEffect(() => {
    if (!selecionado) return;
    const notaAtual = usuario === "brunno" ? selecionado.nota_brunno : selecionado.nota_paloma;
    setNota(notaAtual?.toString() || "");
    setErro(null);
  }, [selecionado, usuario]);

  async function salvarNota() {
    if (!selecionado) return;
    const numero = Number(nota);
    if (!nota.trim() || !Number.isFinite(numero) || numero < 0 || numero > 10) {
      setErro("Escolha uma nota entre 0 e 10.");
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      await api.atualizarFilme(selecionado.id, usuario === "brunno"
        ? { nota_brunno: numero }
        : { nota_paloma: numero });
      await onAtualizado();
      setSelecionado(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao salvar sua nota.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section aria-labelledby="titulo-avaliacoes-pendentes" className="max-w-4xl">
      <div className="mb-6 flex items-end justify-between gap-5">
        <div>
          <p className="eyebrow mb-2 text-[var(--accent-2)]">Sua fila de avaliação</p>
          <h2 id="titulo-avaliacoes-pendentes" className="section-title">Esperando sua nota</h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
            {pendentes.length
              ? `${pendentes.length} ${pendentes.length === 1 ? "título assistido ainda precisa" : "títulos assistidos ainda precisam"} da sua avaliação.`
              : "Você avaliou todos os títulos assistidos até agora."}
          </p>
        </div>
        <p className="shrink-0 font-display text-3xl font-semibold tracking-[-0.05em]">
          {avaliados}<span className="text-base font-normal text-muted">/{filmes.length}</span>
        </p>
      </div>

      <div className="mb-8 h-1 overflow-hidden rounded-full bg-[var(--accent-soft)]" aria-label={`${progresso}% do acervo avaliado por você`}>
        <div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-700" style={{ width: `${progresso}%` }} />
      </div>

      {pendentes.length === 0 ? (
        <div className="empty-state">
          <CheckCircle2 size={30} strokeWidth={1.4} className="text-[var(--accent-2)]" />
          <h3 className="font-display text-lg font-semibold text-ink">
            {filmes.length ? "Sua avaliação está em dia" : "O acervo ainda está vazio"}
          </h3>
          <p className="max-w-sm text-sm leading-relaxed">
            {filmes.length
              ? "Quando um novo título assistido ficar sem a sua nota, ele aparecerá aqui."
              : "Adicione filmes e séries à aba Assistidos para começar a avaliar."}
          </p>
        </div>
      ) : (
        <div>
          {pendentes.map((filme) => {
            const notaOutroPerfil = outroPerfil === "brunno" ? filme.nota_brunno : filme.nota_paloma;
            const metadados = [filme.ano, filme.genero?.split(",")[0], filme.plataforma].filter(Boolean).join(" · ");
            return (
              <article key={filme.id} className="flex items-center gap-3 border-b border-border py-4 first:pt-0 sm:gap-5 sm:py-5">
                <div className="w-16 shrink-0 sm:w-20">
                  <PosterFilme url={filme.banner_url} titulo={filme.titulo} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 font-display text-sm font-semibold leading-snug sm:text-base">{filme.titulo}</h3>
                  <p className="mt-1 truncate text-[11px] text-muted sm:text-xs">{metadados || filme.categoria}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted sm:text-xs">
                    <Star size={12} className={notaOutroPerfil !== null ? "fill-current text-[var(--accent-2)]" : ""} />
                    {notaOutroPerfil !== null
                      ? `${NOME_USUARIO[outroPerfil]} deu ${notaOutroPerfil.toFixed(1)}`
                      : "Você pode deixar a primeira nota"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelecionado(filme)}
                  className="btn-secondary min-h-10 shrink-0 px-3 text-xs sm:px-4"
                  aria-label={`Avaliar ${filme.titulo}`}
                >
                  <Star size={14} /> <span className="hidden min-[380px]:inline">Avaliar</span>
                </button>
              </article>
            );
          })}
        </div>
      )}

      <Modal aberto={!!selecionado} onClose={() => setSelecionado(null)} titulo={`Sua nota para ${selecionado?.titulo || "o título"}`}>
        {selecionado && (
          <form onSubmit={(event) => { event.preventDefault(); salvarNota(); }}>
            <div className="mb-6 flex items-center gap-4 border-y border-border py-4">
              <div className="w-14 shrink-0"><PosterFilme url={selecionado.banner_url} titulo={selecionado.titulo} /></div>
              <div>
                <h3 className="font-display text-base font-semibold">{selecionado.titulo}</h3>
                <p className="mt-1 text-xs text-muted">{[selecionado.ano, selecionado.categoria].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            <label className="block text-sm font-medium">
              Sua nota, {NOME_USUARIO[usuario]}
              <span className="mt-1 block text-xs font-normal text-muted">De 0 a 10, em passos de 0,5.</span>
              <div className="relative mt-3">
                <Star size={22} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 fill-current text-[var(--accent-2)]" />
                <input
                  autoFocus
                  type="number"
                  min={0}
                  max={10}
                  step={0.5}
                  inputMode="decimal"
                  value={nota}
                  onChange={(event) => { setNota(event.target.value); setErro(null); }}
                  className="w-full px-12 py-4 font-display text-2xl font-semibold"
                  placeholder="0–10"
                  aria-describedby={erro ? "erro-nota-perfil" : undefined}
                />
              </div>
            </label>
            {erro && <p id="erro-nota-perfil" role="alert" className="mt-3 text-sm text-red-500">{erro}</p>}
            <div className="mt-6 flex gap-2.5">
              <button type="button" onClick={() => setSelecionado(null)} className="btn-secondary flex-1">Cancelar</button>
              <button type="submit" disabled={salvando} className="btn-primary flex-1">
                <Check size={16} /> {salvando ? "Salvando..." : "Salvar nota"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}
