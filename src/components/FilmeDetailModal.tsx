"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Pencil, Star, Trash2 } from "lucide-react";
import Modal from "./Modal";
import EditorCapaFilme from "./EditorCapaFilme";
import { api } from "@/lib/api";
import { type Filme, media } from "@/lib/types";

interface FilmeDetailModalProps {
  filme: Filme | null;
  aberto: boolean;
  onClose: () => void;
  onAtualizado: () => void;
}

export default function FilmeDetailModal({
  filme,
  aberto,
  onClose,
  onAtualizado,
}: FilmeDetailModalProps) {
  const [editando, setEditando] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [genero, setGenero] = useState("");
  const [plataforma, setPlataforma] = useState("");
  const [linkStreaming, setLinkStreaming] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [categoria, setCategoria] = useState("");
  const [notaBrunno, setNotaBrunno] = useState("");
  const [notaPaloma, setNotaPaloma] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [deletando, setDeletando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const onCloseRef = useRef(onClose);
  const historicoId = useRef<string | null>(null);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!aberto) return;

    let id = historicoId.current;
    if (!id) {
      id = `titulo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      historicoId.current = id;
      window.history.pushState(
        { ...(window.history.state ?? {}), nossoCinemaTitulo: id },
        "",
        window.location.href
      );
    }

    function aoMudarHistorico() {
      if (window.history.state?.nossoCinemaTitulo === id || historicoId.current !== id) return;
      historicoId.current = null;
      onCloseRef.current();
    }

    window.addEventListener("popstate", aoMudarHistorico);
    return () => window.removeEventListener("popstate", aoMudarHistorico);
  }, [aberto]);

  const fecharComHistorico = useCallback(() => {
    const id = historicoId.current;
    if (id && window.history.state?.nossoCinemaTitulo === id) {
      window.history.back();
      return;
    }
    historicoId.current = null;
    onCloseRef.current();
  }, []);

  useEffect(() => {
    if (filme) {
      setTitulo(filme.titulo);
      setGenero(filme.genero);
      setPlataforma(filme.plataforma);
      setLinkStreaming(filme.link_streaming || "");
      setBannerUrl(filme.banner_url || "");
      setCategoria(filme.categoria);
      setNotaBrunno(filme.nota_brunno?.toString() || "");
      setNotaPaloma(filme.nota_paloma?.toString() || "");
      setEditando(false);
      setErro(null);
    }
  }, [filme, aberto]);

  if (!filme || !aberto) return null;

  const filmeAtual = filme;
  const notaMedia = media(filmeAtual);
  const metadados = [filmeAtual.ano, filmeAtual.categoria, filmeAtual.genero]
    .filter(Boolean)
    .join("  ·  ");

  async function salvarEdicoes() {
    if (!titulo.trim()) {
      setErro("O título não pode ficar em branco.");
      return;
    }

    const notaInvalida = [notaBrunno, notaPaloma].some((nota) => {
      if (nota.trim() === "") return false;
      const numero = Number(nota);
      return !Number.isFinite(numero) || numero < 0 || numero > 10;
    });
    if (notaInvalida) {
      setErro("As notas precisam estar entre 0 e 10.");
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      await api.atualizarFilme(filmeAtual.id, {
        titulo: titulo.trim(),
        genero,
        plataforma,
        link_streaming: linkStreaming || undefined,
        banner_url: bannerUrl.trim() || null,
        categoria,
        ...(filmeAtual.status === "assistido"
          ? {
              nota_brunno: notaBrunno.trim() === "" ? null : Number(notaBrunno),
              nota_paloma: notaPaloma.trim() === "" ? null : Number(notaPaloma),
            }
          : {}),
      });
      onAtualizado();
      setEditando(false);
      fecharComHistorico();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao salvar as alterações.");
    } finally {
      setSalvando(false);
    }
  }

  async function deletar() {
    if (!confirm("Tem certeza que quer deletar este título?")) return;
    setDeletando(true);
    setErro(null);
    try {
      await api.removerFilme(filmeAtual.id);
      onAtualizado();
      fecharComHistorico();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao deletar.");
    } finally {
      setDeletando(false);
    }
  }

  return (
    <Modal aberto={aberto} onClose={fecharComHistorico} titulo={titulo} variante="cinema">
      <div className="relative min-h-[300px] overflow-hidden bg-[#111] text-white sm:min-h-[350px]">
        {bannerUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-105 object-cover object-[center_22%] opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/5" />
        <div className="relative flex min-h-[300px] flex-col justify-end p-6 sm:min-h-[350px] sm:p-9">
          <p className="eyebrow mb-2 text-white/55">
            {filmeAtual.status === "assistido" ? "No nosso acervo" : filmeAtual.status === "sugestao_ia" ? "Curadoria para vocês" : "Na nossa fila"}
          </p>
          <h2 className="max-w-[16ch] text-3xl font-semibold leading-[1.03] sm:text-5xl">{filmeAtual.titulo}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-white/65 sm:text-sm">
            {notaMedia !== null && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <Star size={14} fill="currentColor" /> {notaMedia.toFixed(1)}
              </span>
            )}
            <span>{metadados}</span>
          </div>
        </div>
      </div>

      {!editando ? (
        <div className="p-5 sm:p-8">
          <div className="grid gap-7 md:grid-cols-[1.6fr_1fr] md:gap-10">
            <div>
              <p className="eyebrow mb-3 text-muted">Sinopse</p>
              <p className="text-sm leading-7 text-ink/80 sm:text-[15px]">
                {filmeAtual.sinopse || "Ainda sem sinopse. Você pode completar as informações deste título na edição."}
              </p>
              {filmeAtual.motivo_ia && (
                <div className="mt-5 border-l-2 border-[var(--accent)] pl-4">
                  <p className="eyebrow mb-2 text-[var(--accent-2)]">Por que combina com vocês</p>
                  <p className="text-sm leading-6 text-muted">{filmeAtual.motivo_ia}</p>
                </div>
              )}
              <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-border pt-5 text-sm">
                <div>
                  <dt className="text-xs text-muted">Onde assistir</dt>
                  <dd className="mt-1 font-medium">{filmeAtual.plataforma || "Não informado"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Indicação</dt>
                  <dd className="mt-1 font-medium">
                    {filmeAtual.indicado_por ? (filmeAtual.indicado_por === "brunno" ? "Brunno" : "Paloma") : "Não informado"}
                  </dd>
                </div>
                {filmeAtual.fase && (
                  <div className="col-span-2">
                    <dt className="text-xs text-muted">Fase / saga</dt>
                    <dd className="mt-1 font-medium">{filmeAtual.fase}</dd>
                  </div>
                )}
              </dl>
            </div>

            <aside>
              <p className="eyebrow mb-3 text-muted">Nossas notas</p>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
                {(["brunno", "paloma"] as const).map((pessoa) => {
                  const nota = pessoa === "brunno" ? filmeAtual.nota_brunno : filmeAtual.nota_paloma;
                  return (
                    <div key={pessoa} className="flex items-center justify-between border-b border-border py-3">
                      <span className="text-sm capitalize text-muted">{pessoa}</span>
                      <span className="font-display text-2xl font-semibold">
                        {nota !== null ? nota.toFixed(1) : "—"}
                      </span>
                    </div>
                  );
                })}
              </div>
              {filmeAtual.status === "assistido" && (
                <p className="mt-3 text-xs leading-relaxed text-muted">As notas podem ser alteradas ou removidas na edição.</p>
              )}
            </aside>
          </div>

          {erro && <p role="alert" className="mt-5 text-sm text-red-500">{erro}</p>}
          <div className="mt-8 flex flex-wrap gap-2.5 border-t border-border pt-5">
            <button
              onClick={() => {
                setErro(null);
                setEditando(true);
              }}
              className="btn-primary flex-1 sm:flex-none"
            >
              <Pencil size={15} /> {filmeAtual.status === "assistido" ? "Editar informações e notas" : "Editar informações"}
            </button>
            {filmeAtual.link_streaming && (
              <a
                href={filmeAtual.link_streaming}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary flex-1 sm:flex-none"
              >
                Assistir <ArrowUpRight size={15} />
              </a>
            )}
            <button
              onClick={deletar}
              disabled={deletando}
              className="btn-secondary text-red-500 disabled:opacity-50 sm:ml-auto"
            >
              <Trash2 size={15} /> {deletando ? "Deletando..." : "Deletar"}
            </button>
          </div>
        </div>
      ) : (
        <form
          className="p-5 sm:p-8"
          onSubmit={(event) => {
            event.preventDefault();
            salvarEdicoes();
          }}
        >
          <div className="mb-5">
            <p className="eyebrow text-[var(--accent-2)]">Editar título</p>
            <p className="mt-1 text-sm text-muted">Ajuste as informações, a capa e, se quiser, atualize as notas.</p>
          </div>

          <EditorCapaFilme
            titulo={titulo}
            ano={filmeAtual.ano}
            categoria={categoria}
            genero={genero}
            plataforma={plataforma}
            sinopse={filmeAtual.sinopse}
            fase={filmeAtual.fase}
            valor={bannerUrl}
            onChange={setBannerUrl}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted sm:col-span-2">
              Título
              <input
                type="text"
                value={titulo}
                onChange={(e) => {
                  setTitulo(e.target.value);
                  setErro(null);
                }}
                className="px-3 text-sm text-ink"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
              Categoria
              <input type="text" value={categoria} onChange={(e) => setCategoria(e.target.value)} className="px-3 text-sm text-ink" />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
              Gênero
              <input type="text" value={genero} onChange={(e) => setGenero(e.target.value)} className="px-3 text-sm text-ink" />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
              Plataforma
              <input type="text" value={plataforma} onChange={(e) => setPlataforma(e.target.value)} className="px-3 text-sm text-ink" />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
              Link para assistir (URL)
              <input
                type="url"
                value={linkStreaming}
                onChange={(e) => setLinkStreaming(e.target.value)}
                className="px-3 text-sm text-ink"
                placeholder="https://..."
              />
            </label>
          </div>

          {filmeAtual.status === "assistido" && (
            <fieldset className="mt-6 border-t border-border pt-5">
              <legend className="mb-1 font-display text-sm font-semibold text-ink">Nossas notas</legend>
              <p className="mb-4 text-xs text-muted">De 0 a 10. Deixe em branco para remover uma nota.</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-medium text-muted">
                  Nota do Brunno
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    inputMode="decimal"
                    value={notaBrunno}
                    onChange={(e) => {
                      setNotaBrunno(e.target.value);
                      setErro(null);
                    }}
                    className="mt-1.5 w-full px-3 text-sm text-ink"
                    placeholder="Sem nota"
                  />
                </label>
                <label className="text-xs font-medium text-muted">
                  Nota da Paloma
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    inputMode="decimal"
                    value={notaPaloma}
                    onChange={(e) => {
                      setNotaPaloma(e.target.value);
                      setErro(null);
                    }}
                    className="mt-1.5 w-full px-3 text-sm text-ink"
                    placeholder="Sem nota"
                  />
                </label>
              </div>
            </fieldset>
          )}

          {erro && <p role="alert" className="mt-4 text-sm text-red-500">{erro}</p>}
          <div className="mt-6 flex gap-2.5 border-t border-border pt-5">
            <button type="submit" disabled={salvando} className="btn-primary flex-1">
              {salvando ? "Salvando..." : "Salvar alterações"}
            </button>
            <button
              type="button"
              onClick={() => {
                setBannerUrl(filmeAtual.banner_url || "");
                setEditando(false);
              }}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
