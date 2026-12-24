"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, ListFilter, Pencil, Plus, Star } from "lucide-react";
import AppShell from "@/components/AppShell";
import AdicionarFilmeProjetoModal from "@/components/AdicionarFilmeProjetoModal";
import MarcarAssistidoModal from "@/components/MarcarAssistidoModal";
import FilmeDetailModal from "@/components/FilmeDetailModal";
import FilmeCard from "@/components/FilmeCard";
import Modal from "@/components/Modal";
import { EstadoVazio } from "@/components/Interface";
import type { Projeto, Filme, Prioridade } from "@/lib/types";
import { media, PRIORIDADES } from "@/lib/types";

const TEMAS: Record<string, { cor: string; nome: string }> = {
  mcu: { cor: "#e26a52", nome: "Marvel" },
  hp: { cor: "#b397d8", nome: "Harry Potter" },
  sw: { cor: "#e7d46a", nome: "Star Wars" },
  lotr: { cor: "#c9a227", nome: "Senhor dos Anéis" },
};

type Ordem = "adicionado" | "lancamento_asc" | "lancamento_desc" | "titulo";

export default function ProjetoPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [projeto, setProjeto] = useState<Projeto | null>(null);
  const [filmes, setFilmes] = useState<Filme[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [aba, setAba] = useState<"assistido" | "para_assistir">("assistido");
  const [modalAberto, setModalAberto] = useState(false);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const [filmeEditando, setFilmeEditando] = useState<Filme | null>(null);
  const [filmeDetail, setFilmeDetail] = useState<Filme | null>(null);
  const [filmeMarcarAssistido, setFilmeMarcarAssistido] = useState<Filme | null>(null);
  const [ordem, setOrdem] = useState<Ordem>("adicionado");
  const [filtroFarol, setFiltroFarol] = useState<Prioridade | "todos">("todos");

  async function carregar() {
    if (!id) return;
    setCarregando(true);
    try {
      const [resProjeto, resFilmes] = await Promise.all([
        fetch(`/api/projetos/${id}`),
        fetch(`/api/filmes?projetoId=${id}`),
      ]);
      const dataProjeto = await resProjeto.json();
      const dataFilmes = await resFilmes.json();
      if (!resProjeto.ok) throw new Error(dataProjeto.error || "Coleção não encontrada.");
      if (!resFilmes.ok) throw new Error(dataFilmes.error || "Erro ao carregar títulos.");
      setProjeto(dataProjeto.projeto);
      setFilmes(dataFilmes.filmes || []);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar coleção.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => { carregar(); }, [id]);

  const stats = useMemo(() => {
    const assistidos = filmes.filter((f) => f.status === "assistido");
    const notas = assistidos.map(media).filter((n): n is number => n !== null);
    return {
      assistidos: assistidos.length,
      paraAssistir: filmes.filter((f) => f.status === "para_assistir").length,
      media: notas.length ? (notas.reduce((a, b) => a + b, 0) / notas.length).toFixed(1) : "—",
      percentual: filmes.length ? Math.round((assistidos.length / filmes.length) * 100) : 0,
    };
  }, [filmes]);

  const filmesDaAba = useMemo(() => {
    const lista = filmes.filter((f) => f.status === aba && (filtroFarol === "todos" || f.prioridade === filtroFarol));
    if (ordem === "adicionado") return lista;
    return [...lista].sort((a, b) => {
      if (ordem === "titulo") return a.titulo.localeCompare(b.titulo, "pt-BR");
      const direcao = ordem === "lancamento_asc" ? 1 : -1;
      if (a.ano === null && b.ano === null) return 0;
      if (a.ano === null) return 1;
      if (b.ano === null) return -1;
      return (a.ano - b.ano) * direcao;
    });
  }, [filmes, aba, ordem, filtroFarol]);

  const contagemFarol = useMemo(() => {
    const daAba = filmes.filter((f) => f.status === aba);
    return {
      todos: daAba.length,
      obrigatorio: daAba.filter((f) => f.prioridade === "obrigatorio").length,
      recomendado: daAba.filter((f) => f.prioridade === "recomendado").length,
      pular: daAba.filter((f) => f.prioridade === "pular").length,
    };
  }, [filmes, aba]);

  const temaCfg = projeto?.tema ? TEMAS[projeto.tema] : null;
  const capa = filmes.find((f) => f.banner_url)?.banner_url;

  function abrirAdicao() {
    setFilmeEditando(null);
    setModalAberto(true);
  }

  function abrirEdicao(filme: Filme) {
    setFilmeEditando(filme);
    setModalAberto(true);
  }

  if (carregando) {
    return <AppShell><div className="flex min-h-[60dvh] items-center justify-center"><span className="loading-ring" aria-label="Carregando" /></div></AppShell>;
  }

  if (!projeto) {
    return (
      <AppShell>
        <EstadoVazio titulo="Coleção não encontrada" descricao={erro || "Ela pode ter sido removida."} acao={<Link href="/projetos" className="btn-secondary"><ArrowLeft size={16} /> Voltar às coleções</Link>} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Link href="/projetos" className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm text-muted transition-colors hover:text-ink"><ArrowLeft size={16} /> Coleções</Link>

      <section className="relative isolate mb-8 overflow-hidden rounded-[28px] bg-[#111] text-white sm:mb-12">
        {capa && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={capa} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-45" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/65 to-black/25" />
        <div className="p-6 sm:p-9 lg:p-12">
          <div className="flex min-h-[250px] flex-col justify-end sm:min-h-[290px]">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-xl backdrop-blur-lg">{projeto.emoji || "✦"}</div>
            {temaCfg && <p className="eyebrow mb-2" style={{ color: temaCfg.cor }}>{temaCfg.nome}</p>}
            <h1 className="max-w-[16ch] text-4xl font-semibold leading-[1.02] sm:text-6xl">{projeto.nome}</h1>
            {projeto.descricao && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/60">{projeto.descricao}</p>}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-5 border-t border-white/15 pt-6 sm:grid-cols-4">
            <div><p className="text-xs text-white/45">Assistidos</p><p className="mt-1 font-display text-2xl font-semibold">{stats.assistidos}</p></div>
            <div><p className="text-xs text-white/45">Na fila</p><p className="mt-1 font-display text-2xl font-semibold">{stats.paraAssistir}</p></div>
            <div><p className="text-xs text-white/45">Média</p><p className="mt-1 inline-flex items-center gap-1.5 font-display text-2xl font-semibold"><Star size={16} fill="currentColor" />{stats.media}</p></div>
            <div><p className="text-xs text-white/45">Concluído</p><p className="mt-1 font-display text-2xl font-semibold">{stats.percentual}%</p></div>
          </div>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-white transition-all" style={{ width: `${stats.percentual}%` }} /></div>
        </div>
      </section>

      <section>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-border bg-surface-alt p-1" role="tablist" aria-label="Status dos títulos">
            {(["assistido", "para_assistir"] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={aba === tab}
                onClick={() => setAba(tab)}
                className="min-h-10 rounded-full px-4 text-xs font-semibold transition-colors sm:px-5 sm:text-sm"
                style={{ background: aba === tab ? "var(--ink)" : "transparent", color: aba === tab ? "var(--surface)" : "var(--muted)" }}
              >
                {tab === "assistido" ? `Assistidos · ${stats.assistidos}` : `Para assistir · ${stats.paraAssistir}`}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setFiltrosAbertos(true)} className="btn-secondary px-3" aria-label="Filtrar e ordenar coleção">
              <ListFilter size={16} /><span className="hidden sm:inline">Filtrar e ordenar</span>
              {filtroFarol !== "todos" && <span className="h-2 w-2 rounded-full" style={{ background: PRIORIDADES[filtroFarol].cor }} />}
            </button>
            {aba === "para_assistir" && <button onClick={abrirAdicao} className="btn-primary"><Plus size={16} /><span className="hidden sm:inline">Adicionar</span></button>}
          </div>
        </div>

        {erro && <p role="alert" className="mb-5 text-sm text-red-500">{erro}</p>}
        {filmesDaAba.length === 0 ? (
          <EstadoVazio
            titulo={filtroFarol === "todos" ? "Nenhum título nesta seção" : "Nenhum título com este farol"}
            descricao={filtroFarol === "todos" ? (aba === "para_assistir" ? "Adicione filmes à maratona para começar." : "Os títulos assistidos desta coleção aparecem aqui.") : "Escolha outro farol ou limpe o filtro."}
            acao={filtroFarol !== "todos" ? <button onClick={() => setFiltroFarol("todos")} className="btn-secondary">Limpar filtro</button> : aba === "para_assistir" ? <button onClick={abrirAdicao} className="btn-primary"><Plus size={16} /> Adicionar título</button> : undefined}
          />
        ) : (
          <div className="movie-grid">
            {filmesDaAba.map((filme) => (
              <FilmeCard
                key={filme.id}
                filme={filme}
                onOpen={() => setFilmeDetail(filme)}
                rodape={aba === "para_assistir" ? (
                  <div className="flex gap-1.5">
                    <button onClick={() => setFilmeMarcarAssistido(filme)} className="btn-secondary min-h-9 flex-1 px-2 py-2 text-[11px]"><Check size={13} /> Assistido</button>
                    <button onClick={() => abrirEdicao(filme)} className="btn-secondary min-h-9 w-9 px-0 py-2" aria-label={`Editar ${filme.titulo}`}><Pencil size={13} /></button>
                  </div>
                ) : undefined}
              />
            ))}
          </div>
        )}
      </section>

      <Modal aberto={filtrosAbertos} onClose={() => setFiltrosAbertos(false)} titulo="Filtrar e ordenar">
        <div className="flex flex-col gap-5">
          <label className="flex flex-col gap-1.5 text-sm font-medium">Ordenar por
            <select value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} className="px-3">
              <option value="adicionado">Ordem adicionada</option>
              <option value="lancamento_asc">Mais antigos primeiro</option>
              <option value="lancamento_desc">Mais recentes primeiro</option>
              <option value="titulo">Ordem alfabética</option>
            </select>
          </label>
          <fieldset>
            <legend className="mb-3 text-sm font-medium">Farol de importância</legend>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setFiltroFarol("todos")} className="filter-chip" data-active={filtroFarol === "todos"}>Todos · {contagemFarol.todos}</button>
              {(Object.keys(PRIORIDADES) as Prioridade[]).map((prioridade) => (
                <button key={prioridade} onClick={() => setFiltroFarol(prioridade)} disabled={contagemFarol[prioridade] === 0} className="filter-chip disabled:opacity-40" data-active={filtroFarol === prioridade}>
                  <span className="mr-1.5 h-2 w-2 rounded-full" style={{ background: PRIORIDADES[prioridade].cor }} />{PRIORIDADES[prioridade].label} · {contagemFarol[prioridade]}
                </button>
              ))}
            </div>
          </fieldset>
          <button onClick={() => setFiltrosAbertos(false)} className="btn-primary w-full">Ver títulos</button>
        </div>
      </Modal>

      {id && (
        <AdicionarFilmeProjetoModal
          projetoId={id}
          aberto={modalAberto}
          filmeEditando={filmeEditando}
          onFechar={() => { setModalAberto(false); setFilmeEditando(null); }}
          onAdicionado={carregar}
        />
      )}
      <FilmeDetailModal filme={filmeDetail} aberto={!!filmeDetail} onClose={() => setFilmeDetail(null)} onAtualizado={carregar} />
      <MarcarAssistidoModal
        filme={filmeMarcarAssistido}
        aberto={!!filmeMarcarAssistido}
        onFechar={() => setFilmeMarcarAssistido(null)}
        onSalvar={carregar}
        onAssistido={() => setAba("assistido")}
      />
    </AppShell>
  );
}
