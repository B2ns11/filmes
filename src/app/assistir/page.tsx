"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ListFilter, Plus, Search, Sparkles, X } from "lucide-react";
import AppShell from "@/components/AppShell";
import FilmeCard from "@/components/FilmeCard";
import FilmeFormModal from "@/components/FilmeFormModal";
import FilmeDetailModal from "@/components/FilmeDetailModal";
import MarcarAssistidoModal from "@/components/MarcarAssistidoModal";
import FiltrosGenero from "@/components/FiltrosGenero";
import FiltroPlataforma from "@/components/FiltroPlataforma";
import HeroFilme from "@/components/HeroFilme";
import Modal from "@/components/Modal";
import { CabecalhoSecao, EstadoVazio } from "@/components/Interface";
import { api } from "@/lib/api";
import type { Filme } from "@/lib/types";

export default function AssistirPage() {
  const [paraAssistir, setParaAssistir] = useState<Filme[]>([]);
  const [sugestoes, setSugestoes] = useState<Filme[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoIA, setAvisoIA] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [generosEscolhidos, setGenerosEscolhidos] = useState<string[]>([]);
  const [plataformasEscolhidas, setPlataformasEscolhidas] = useState<string[]>([]);
  const [filmeDetail, setFilmeDetail] = useState<Filme | null>(null);
  const [filmeAssistido, setFilmeAssistido] = useState<Filme | null>(null);

  async function carregar() {
    setCarregando(true);
    try {
      const [fila, curadoria] = await Promise.all([
        api.listarFilmes("para_assistir"),
        api.listarFilmes("sugestao_ia"),
      ]);
      setParaAssistir(fila.filmes);
      setSugestoes(curadoria.filmes);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => { carregar(); }, []);

  const plataformas = useMemo(() => {
    const valores = new Set<string>();
    paraAssistir.forEach((f) => f.plataforma && valores.add(f.plataforma));
    return Array.from(valores).sort();
  }, [paraAssistir]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return paraAssistir.filter((f) => {
      if (termo && ![f.titulo, f.genero, f.plataforma].some((v) => v.toLocaleLowerCase("pt-BR").includes(termo))) return false;
      if (generosEscolhidos.length > 0) {
        const generos = f.genero.split(",").map((g) => g.trim().toLocaleLowerCase("pt-BR"));
        if (!generosEscolhidos.some((g) => generos.includes(g.toLocaleLowerCase("pt-BR")))) return false;
      }
      return plataformasEscolhidas.length === 0 || plataformasEscolhidas.includes(f.plataforma);
    });
  }, [paraAssistir, busca, generosEscolhidos, plataformasEscolhidas]);

  const destaque = paraAssistir.find((f) => f.banner_url) || paraAssistir[0];
  const filtrosAtivos = generosEscolhidos.length + plataformasEscolhidas.length;
  const buscaAtiva = Boolean(busca.trim() || filtrosAtivos);

  async function gerarSugestoes() {
    setGerando(true);
    setAvisoIA(null);
    try {
      const { sugestoes: novas } = await api.gerarSugestoes();
      setSugestoes((atuais) => [...novas, ...atuais]);
      setAvisoIA(novas.length ? `${novas.length} ${novas.length === 1 ? "nova sugestão" : "novas sugestões"} chegaram.` : "Nenhuma sugestão nova desta vez. Tente atualizar os perfis.");
    } catch (e) {
      setAvisoIA(e instanceof Error ? e.message : "Erro ao gerar sugestões.");
    } finally {
      setGerando(false);
    }
  }

  async function aprovar(id: string) {
    try {
      await api.atualizarFilme(id, { status: "para_assistir" });
      setSugestoes((atuais) => atuais.filter((f) => f.id !== id));
      carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao aprovar sugestão.");
    }
  }

  async function rejeitar(id: string) {
    try {
      await api.removerFilme(id);
      setSugestoes((atuais) => atuais.filter((f) => f.id !== id));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao rejeitar sugestão.");
    }
  }

  function limparFiltros() {
    setBusca("");
    setGenerosEscolhidos([]);
    setPlataformasEscolhidas([]);
  }

  return (
    <AppShell>
      {!carregando && destaque && !buscaAtiva && (
        <div className="mb-9 sm:mb-12">
          <HeroFilme
            filme={destaque}
            eyebrow="Próximo da nossa fila"
            onOpen={() => setFilmeDetail(destaque)}
            acao={
              <button onClick={() => setFilmeAssistido(destaque)} className="btn-secondary border-white/25 bg-white/10 text-white hover:bg-white/20">
                <Check size={16} /> Marcar assistido
              </button>
            }
          />
        </div>
      )}

      <section className="mb-10 sm:mb-12">
        <CabecalhoSecao
          titulo="Curadoria para vocês"
          descricao="A IA cruza o gosto dos dois para encontrar o próximo título."
          acao={
            <button onClick={gerarSugestoes} disabled={gerando} className="btn-secondary">
              <Sparkles size={16} className="text-[var(--accent)]" />
              <span className="hidden sm:inline">{gerando ? "Criando curadoria..." : "Gerar sugestões"}</span>
              <span className="sm:hidden">{gerando ? "..." : "Gerar"}</span>
            </button>
          }
        />
        {avisoIA && <p className="mb-4 text-sm text-muted" role="status">{avisoIA}</p>}
        {sugestoes.length === 0 ? (
          <EstadoVazio
            titulo="Uma curadoria só de vocês"
            descricao="Gere sugestões com base nas notas e preferências dos dois perfis."
            acao={<button onClick={gerarSugestoes} disabled={gerando} className="btn-primary"><Sparkles size={16} /> Criar sugestões</button>}
          />
        ) : (
          <div className="movie-rail items-start">
            {sugestoes.map((f) => (
              <FilmeCard
                key={f.id}
                filme={f}
                onOpen={() => setFilmeDetail(f)}
                rodape={
                  <div className="flex gap-1.5">
                    <button onClick={() => aprovar(f.id)} className="btn-primary min-h-9 flex-1 px-2 py-2 text-[11px]"><Check size={13} /> Quero ver</button>
                    <button onClick={() => rejeitar(f.id)} className="btn-secondary min-h-9 px-3 py-2 text-[11px]" aria-label={`Rejeitar ${f.titulo}`}><X size={14} /></button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2 text-[var(--accent-2)]">Nossa fila</p>
            <h1 className="page-title">Para assistir</h1>
            <p className="mt-2 text-sm text-muted">{paraAssistir.length} {paraAssistir.length === 1 ? "título esperando" : "títulos esperando"} por vocês.</p>
          </div>
          <button onClick={() => setModalAberto(true)} className="btn-primary"><Plus size={17} /> Adicionar</button>
        </div>

        <div className="mb-7 flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Buscar na fila</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar na nossa fila" className="w-full rounded-full py-3 pl-11 pr-10 text-sm" />
            {busca && <button onClick={() => setBusca("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted" aria-label="Limpar busca"><X size={16} /></button>}
          </label>
          <button onClick={() => setFiltrosAbertos(true)} className="btn-secondary shrink-0 px-3 sm:px-4" aria-label="Abrir filtros">
            <ListFilter size={17} /><span className="hidden sm:inline">Filtrar</span>
            {filtrosAtivos > 0 && <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] text-white">{filtrosAtivos}</span>}
          </button>
        </div>

        {erro && <p role="alert" className="mb-5 text-sm text-red-500">{erro}</p>}
        {carregando && <div className="flex min-h-48 items-center justify-center"><span className="loading-ring" aria-label="Carregando" /></div>}
        {!carregando && paraAssistir.length === 0 && (
          <EstadoVazio titulo="A fila está aberta" descricao="Adicione um título ou aprove uma das sugestões da curadoria." acao={<button onClick={() => setModalAberto(true)} className="btn-primary"><Plus size={16} /> Adicionar à fila</button>} />
        )}
        {!carregando && paraAssistir.length > 0 && filtrados.length === 0 && (
          <EstadoVazio titulo="Nada por aqui" descricao="Nenhum título da fila corresponde à busca e aos filtros." acao={<button onClick={limparFiltros} className="btn-secondary">Limpar busca e filtros</button>} />
        )}
        {!carregando && filtrados.length > 0 && (
          <div className="movie-grid">
            {filtrados.map((f) => (
              <FilmeCard
                key={f.id}
                filme={f}
                onOpen={() => setFilmeDetail(f)}
                rodape={<button onClick={() => setFilmeAssistido(f)} className="btn-secondary min-h-9 w-full px-2 py-2 text-[11px]"><Check size={13} /> Marcar assistido</button>}
              />
            ))}
          </div>
        )}
      </section>

      <Modal aberto={filtrosAbertos} onClose={() => setFiltrosAbertos(false)} titulo="Filtrar nossa fila">
        <div className="flex flex-col gap-4">
          <FiltroPlataforma plataformas={plataformas} selecionadas={plataformasEscolhidas} onChange={setPlataformasEscolhidas} />
          <FiltrosGenero generosEscolhidos={generosEscolhidos} onChange={setGenerosEscolhidos} />
          <div className="sticky bottom-0 flex gap-2 border-t border-border bg-card pt-4">
            <button onClick={limparFiltros} className="btn-secondary flex-1">Limpar tudo</button>
            <button onClick={() => setFiltrosAbertos(false)} className="btn-primary flex-1">Ver resultados</button>
          </div>
        </div>
      </Modal>

      <FilmeFormModal aberto={modalAberto} onClose={() => setModalAberto(false)} onCriado={carregar} status="para_assistir" />
      <FilmeDetailModal filme={filmeDetail} aberto={!!filmeDetail} onClose={() => setFilmeDetail(null)} onAtualizado={carregar} />
      <MarcarAssistidoModal filme={filmeAssistido} aberto={!!filmeAssistido} onFechar={() => setFilmeAssistido(null)} onSalvar={carregar} />
    </AppShell>
  );
}
