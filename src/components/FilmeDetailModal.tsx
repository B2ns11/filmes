"use client";

import { useEffect, useState } from "react";
import Modal from "./Modal";
import { api } from "@/lib/api";
import { type Filme, media, avaliacaoBadge } from "@/lib/types";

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
  const [categoria, setCategoria] = useState("");
  const [notaBrunno, setNotaBrunno] = useState("");
  const [notaPaloma, setNotaPaloma] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [deletando, setDeletando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (filme) {
      setTitulo(filme.titulo);
      setGenero(filme.genero);
      setPlataforma(filme.plataforma);
      setLinkStreaming(filme.link_streaming || "");
      setCategoria(filme.categoria);
      setNotaBrunno(filme.nota_brunno?.toString() || "");
      setNotaPaloma(filme.nota_paloma?.toString() || "");
      setEditando(false);
      setErro(null);
    }
  }, [filme, aberto]);

  if (!filme || !aberto) return null;

  const filmeAtual = filme;
  const badge = avaliacaoBadge(media(filmeAtual));

  async function salvarEdicoes() {
    if (!titulo.trim()) {
      setErro("O título não pode ficar em branco.");
      return;
    }

    const notas = [notaBrunno, notaPaloma];
    const notaInvalida = notas.some((nota) => {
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
      onClose();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao salvar as alterações.");
    } finally {
      setSalvando(false);
    }
  }

  async function deletar() {
    if (!confirm("Tem certeza que quer deletar?")) return;
    setDeletando(true);
    try {
      await api.removerFilme(filmeAtual.id);
      onAtualizado();
      onClose();
    } finally {
      setDeletando(false);
    }
  }

  return (
    <Modal aberto={aberto} onClose={onClose} titulo={titulo}>
      <div className="flex flex-col gap-4">
        {!editando ? (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-muted">Categoria</p>
                <p className="text-sm font-medium">{filmeAtual.categoria}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted">Avaliação média</p>
                <p className="text-sm font-semibold">{badge.emoji} {media(filmeAtual) ?? "—"}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted">Gênero</p>
                <p className="text-sm font-medium">{filmeAtual.genero}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Plataforma</p>
                <p className="text-sm font-medium">{filmeAtual.plataforma}</p>
              </div>
            </div>

            {(filmeAtual.nota_brunno !== null || filmeAtual.nota_paloma !== null) && (
              <div className="grid grid-cols-2 gap-4">
                {filmeAtual.nota_brunno !== null && (
                  <div>
                    <p className="text-xs text-muted">Nota Brunno</p>
                    <p className="text-sm font-medium">{filmeAtual.nota_brunno}</p>
                  </div>
                )}
                {filmeAtual.nota_paloma !== null && (
                  <div>
                    <p className="text-xs text-muted">Nota Paloma</p>
                    <p className="text-sm font-medium">{filmeAtual.nota_paloma}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  setErro(null);
                  setEditando(true);
                }}
                className="flex-1 rounded-app px-3 py-2 text-sm font-medium text-white"
                style={{ background: "var(--accent)" }}
              >
                {filmeAtual.status === "assistido" ? "Editar informações e notas" : "Editar"}
              </button>
              <button
                onClick={deletar}
                disabled={deletando}
                className="flex-1 rounded-app border border-red-500 px-3 py-2 text-sm font-medium text-red-500 hover:bg-red-500/10 disabled:opacity-60"
              >
                {deletando ? "Deletando..." : "Deletar"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs text-muted">Título</label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="mt-1 w-full rounded-app border border-border bg-surface-alt px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label className="text-xs text-muted">Categoria</label>
                <input
                  type="text"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="mt-1 w-full rounded-app border border-border bg-surface-alt px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label className="text-xs text-muted">Gênero</label>
                <input
                  type="text"
                  value={genero}
                  onChange={(e) => setGenero(e.target.value)}
                  className="mt-1 w-full rounded-app border border-border bg-surface-alt px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label className="text-xs text-muted">Plataforma</label>
                <input
                  type="text"
                  value={plataforma}
                  onChange={(e) => setPlataforma(e.target.value)}
                  className="mt-1 w-full rounded-app border border-border bg-surface-alt px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label className="text-xs text-muted">Link para assistir (URL)</label>
                <input
                  type="url"
                  value={linkStreaming}
                  onChange={(e) => setLinkStreaming(e.target.value)}
                  className="mt-1 w-full rounded-app border border-border bg-surface-alt px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                  placeholder="https://..."
                />
              </div>

              {filmeAtual.status === "assistido" && (
                <div>
                  <p className="mb-2 text-xs text-muted">
                    Notas de 0 a 10 (deixe em branco para remover)
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-xs text-muted">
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
                        className="mt-1 min-h-11 w-full rounded-app border border-border bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-[var(--accent)]"
                        placeholder="Sem nota"
                      />
                    </label>
                    <label className="text-xs text-muted">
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
                        className="mt-1 min-h-11 w-full rounded-app border border-border bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-[var(--accent)]"
                        placeholder="Sem nota"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {erro && <p className="text-sm text-red-500">{erro}</p>}

            <div className="flex gap-2 pt-2">
              <button
                onClick={salvarEdicoes}
                disabled={salvando}
                className="flex-1 rounded-app px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
                style={{ background: "var(--accent)" }}
              >
                {salvando ? "Salvando..." : "Salvar"}
              </button>
              <button
                onClick={() => setEditando(false)}
                className="flex-1 rounded-app border border-border px-3 py-2 text-sm font-medium hover:bg-surface-alt"
              >
                Cancelar
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
