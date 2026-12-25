"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FolderPlus, Pencil, Plus, Trash2 } from "lucide-react";
import AppShell from "@/components/AppShell";
import Modal from "@/components/Modal";
import { EstadoVazio } from "@/components/Interface";
import { useEstadoAba } from "@/lib/useUsuario";
import type { Filme, Projeto, TemaProjeto } from "@/lib/types";

const TEMAS: Record<string, { cor: string; nome: string }> = {
  mcu: { cor: "#e26a52", nome: "Marvel" },
  hp: { cor: "#b397d8", nome: "Harry Potter" },
  sw: { cor: "#e7d46a", nome: "Star Wars" },
  lotr: { cor: "#c9a227", nome: "Senhor dos Anéis" },
};

export default function ProjetosPage() {
  const [projetos, setProjetos] = useEstadoAba<Projeto[]>("projetos:lista", []);
  const [filmes, setFilmes] = useEstadoAba<Filme[]>("projetos:filmes", []);
  const [carregou, setCarregou] = useEstadoAba("projetos:carregou", false);
  const [carregando, setCarregando] = useState(!carregou);
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Projeto | null>(null);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [emoji, setEmoji] = useState("✦");
  const [tema, setTema] = useState<TemaProjeto | "">("");
  const [salvando, setSalvando] = useState(false);
  const [deletando, setDeletando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function carregar(mostrarCarregamento = false) {
    if (mostrarCarregamento) setCarregando(true);
    try {
      const [resProjetos, resFilmes] = await Promise.all([fetch("/api/projetos"), fetch("/api/filmes")]);
      const dataProjetos = await resProjetos.json();
      const dataFilmes = await resFilmes.json();
      if (!resProjetos.ok) throw new Error(dataProjetos.error || "Erro ao carregar coleções.");
      if (!resFilmes.ok) throw new Error(dataFilmes.error || "Erro ao carregar títulos.");
      setProjetos(dataProjetos.projetos || []);
      setFilmes(dataFilmes.filmes || []);
      setCarregou(true);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar coleções.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => { carregar(!carregou); }, []);

  const filmesPorProjeto = useMemo(() => {
    const mapa = new Map<string, Filme[]>();
    filmes.forEach((filme) => {
      if (!filme.projeto_id) return;
      mapa.set(filme.projeto_id, [...(mapa.get(filme.projeto_id) || []), filme]);
    });
    return mapa;
  }, [filmes]);

  function resetForm() {
    setNome("");
    setDescricao("");
    setEmoji("✦");
    setTema("");
  }

  function abrirCriacao() {
    setEditando(null);
    resetForm();
    setErro(null);
    setModalAberto(true);
  }

  function abrirEdicao(projeto: Projeto) {
    setEditando(projeto);
    setNome(projeto.nome);
    setDescricao(projeto.descricao || "");
    setEmoji(projeto.emoji || "✦");
    setTema(projeto.tema || "");
    setErro(null);
    setModalAberto(true);
  }

  function fecharModal() {
    setModalAberto(false);
    setEditando(null);
    resetForm();
    setErro(null);
  }

  async function salvar() {
    if (!nome.trim()) return;
    setSalvando(true);
    setErro(null);
    try {
      const res = await fetch(editando ? `/api/projetos/${editando.id}` : "/api/projetos", {
        method: editando ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nome.trim(), descricao, emoji, tema: tema || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao salvar coleção.");
      fecharModal();
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao salvar coleção.");
    } finally {
      setSalvando(false);
    }
  }

  async function deletar(projeto: Projeto) {
    if (!confirm(`Deletar a coleção “${projeto.nome}”?`)) return;
    setDeletando(projeto.id);
    setErro(null);
    try {
      const res = await fetch(`/api/projetos/${projeto.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao deletar coleção.");
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao deletar coleção.");
    } finally {
      setDeletando(null);
    }
  }

  return (
    <AppShell>
      <section className="mb-8 mt-3 sm:mb-12 sm:mt-6">
        <p className="eyebrow mb-3 text-[var(--accent-2)]">Maratonas, sagas e listas</p>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="page-title">Coleções</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">Universos inteiros organizados do seu jeito, com ordem, prioridades e progresso.</p>
          </div>
          <button onClick={abrirCriacao} className="btn-primary"><Plus size={17} /> Nova coleção</button>
        </div>
      </section>

      {erro && !modalAberto && <p role="alert" className="mb-5 text-sm text-red-500">{erro}</p>}
      {carregando ? (
        <div className="flex min-h-64 items-center justify-center"><span className="loading-ring" aria-label="Carregando" /></div>
      ) : projetos.length === 0 ? (
        <EstadoVazio
          titulo="Crie a primeira coleção"
          descricao="Reúna uma saga, organize uma maratona ou monte uma lista temática."
          acao={<button onClick={abrirCriacao} className="btn-primary"><FolderPlus size={16} /> Criar coleção</button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projetos.map((projeto, index) => {
            const titulos = filmesPorProjeto.get(projeto.id) || [];
            const capa = titulos.find((f) => f.banner_url)?.banner_url;
            const assistidos = titulos.filter((f) => f.status === "assistido").length;
            const temaCfg = projeto.tema ? TEMAS[projeto.tema] : null;
            return (
              <article
                key={projeto.id}
                className={`group relative isolate flex min-h-[330px] flex-col overflow-hidden rounded-[26px] bg-[#111] text-white shadow-lg ${index === 0 && projetos.length > 2 ? "md:col-span-2" : ""}`}
              >
                {capa && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={capa} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-65 transition-transform duration-700 group-hover:scale-105" />
                )}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/50 to-black/10" />
                <Link href={`/projeto/${projeto.id}`} className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div className="flex items-start justify-between">
                    <span className="flex h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 px-3 text-lg backdrop-blur-lg">{projeto.emoji || "✦"}</span>
                    <ArrowUpRight size={21} className="text-white/70 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                  <div>
                    {temaCfg && <p className="eyebrow mb-2" style={{ color: temaCfg.cor }}>{temaCfg.nome}</p>}
                    <h2 className="max-w-[15ch] text-3xl font-semibold leading-[1.04] sm:text-4xl">{projeto.nome}</h2>
                    {projeto.descricao && <p className="mt-3 line-clamp-2 max-w-lg text-sm leading-relaxed text-white/60">{projeto.descricao}</p>}
                    <p className="mt-4 text-xs font-medium text-white/65">{titulos.length} {titulos.length === 1 ? "título" : "títulos"} · {assistidos} assistidos</p>
                  </div>
                </Link>
                <div className="flex gap-2 border-t border-white/15 p-3">
                  <button onClick={() => abrirEdicao(projeto)} className="flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-xs text-white/65 transition-colors hover:bg-white/10 hover:text-white"><Pencil size={13} /> Editar</button>
                  <button onClick={() => deletar(projeto)} disabled={deletando === projeto.id} className="flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-xs text-white/65 transition-colors hover:bg-white/10 hover:text-red-300 disabled:opacity-50"><Trash2 size={13} />{deletando === projeto.id ? "Deletando..." : "Deletar"}</button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal aberto={modalAberto} onClose={fecharModal} titulo={editando ? "Editar coleção" : "Nova coleção"}>
        <form onSubmit={(e) => { e.preventDefault(); salvar(); }} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">Nome
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Marvel até o fim" className="px-3" autoFocus />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">Descrição
            <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Qual é a ideia desta maratona?" className="resize-none p-3" rows={3} />
          </label>
          <div className="grid grid-cols-[80px_1fr] gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-medium">Símbolo
              <input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={4} className="px-2 text-center text-xl" aria-label="Símbolo da coleção" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">Universo
              <select value={tema || ""} onChange={(e) => setTema(e.target.value as TemaProjeto | "")} className="px-3">
                <option value="">Personalizado</option>
                <option value="mcu">Marvel</option>
                <option value="hp">Harry Potter</option>
                <option value="sw">Star Wars</option>
                <option value="lotr">Senhor dos Anéis</option>
              </select>
            </label>
          </div>
          {erro && <p role="alert" className="text-sm text-red-500">{erro}</p>}
          <div className="mt-2 flex gap-2.5">
            <button type="button" onClick={fecharModal} className="btn-secondary flex-1">Cancelar</button>
            <button type="submit" disabled={salvando || !nome.trim()} className="btn-primary flex-1">{salvando ? "Salvando..." : "Salvar coleção"}</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
