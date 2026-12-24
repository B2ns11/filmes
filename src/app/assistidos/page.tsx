"use client";

import { useEffect, useMemo, useState } from "react";
import { ListFilter, Plus, Search, X } from "lucide-react";
import AppShell from "@/components/AppShell";
import FilmeCard from "@/components/FilmeCard";
import FilmeFormModal from "@/components/FilmeFormModal";
import FilmeDetailModal from "@/components/FilmeDetailModal";
import FiltrosGenero from "@/components/FiltrosGenero";
import FiltroPlataforma from "@/components/FiltroPlataforma";
import FiltroClasse from "@/components/FiltroClasse";
import HeroFilme from "@/components/HeroFilme";
import Modal from "@/components/Modal";
import { CabecalhoSecao, EstadoVazio } from "@/components/Interface";
import { api } from "@/lib/api";
import { media, type Filme, type CriterioAvaliacao } from "@/lib/types";

const CRITERIOS_PADRAO: CriterioAvaliacao[] = [
  { label: "Vale cada segundo", emoji: "★", notaMinima: 8 },
  { label: "Dá pro gasto", emoji: "•", notaMinima: 5, notaMaxima: 7.99 },
  { label: "Sai dessa!", emoji: "×", notaMinima: 0, notaMaxima: 4.99 },
];

type Ordem = "recentes" | "nota" | "titulo";

export default function AssistidosPage() {
  const [filmes, setFilmes] = useState<Filme[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [generosEscolhidos, setGenerosEscolhidos] = useState<string[]>([]);
  const [plataformasEscolhidas, setPlataformasEscolhidas] = useState<string[]>([]);
  const [classesEscolhidas, setClassesEscolhidas] = useState<string[]>([]);
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  const [filmeDetail, setFilmeDetail] = useState<Filme | null>(null);
  const [criterios, setCriterios] = useState<CriterioAvaliacao[]>(CRITERIOS_PADRAO);

  async function carregar() {
    setCarregando(true);
    try {
      const { filmes } = await api.listarFilmes("assistido");
      setFilmes(filmes);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    api.obterPerfil()
      .then((data) => {
        if (data.perfil?.criterios_avaliacao) setCriterios(data.perfil.criterios_avaliacao);
      })
      .catch(() => {});
  }, []);

  const plataformas = useMemo(() => {
    const valores = new Set<string>();
    filmes.forEach((f) => f.plataforma && valores.add(f.plataforma));
    return Array.from(valores).sort();
  }, [filmes]);

  function obterClasseFilme(filme: Filme): string | null {
    const notaFilme = media(filme);
    if (notaFilme === null) return null;
    for (const criterio of criterios) {
      if (
        notaFilme >= criterio.notaMinima &&
        (criterio.notaMaxima === undefined || notaFilme <= criterio.notaMaxima)
      ) return criterio.label;
    }
    return null;
  }

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    const lista = filmes.filter((f) => {
      if (termo && ![f.titulo, f.genero, f.plataforma].some((v) => v.toLocaleLowerCase("pt-BR").includes(termo))) {
        return false;
      }
      if (classesEscolhidas.length > 0) {
        const classe = obterClasseFilme(f);
        if (!classe || !classesEscolhidas.includes(classe)) return false;
      }
      if (generosEscolhidos.length > 0) {
        const generos = f.genero.split(",").map((g) => g.trim().toLocaleLowerCase("pt-BR"));
        if (!generosEscolhidos.some((g) => generos.includes(g.toLocaleLowerCase("pt-BR")))) return false;
      }
      if (plataformasEscolhidas.length > 0 && !plataformasEscolhidas.includes(f.plataforma)) return false;
      return true;
    });

    return [...lista].sort((a, b) => {
      if (ordem === "titulo") return a.titulo.localeCompare(b.titulo, "pt-BR");
      if (ordem === "nota") return (media(b) ?? -1) - (media(a) ?? -1);
      return new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime();
    });
  }, [filmes, busca, generosEscolhidos, plataformasEscolhidas, classesEscolhidas, criterios, ordem]);

  const melhores = useMemo(
    () => [...filmes]
      .filter((f) => (media(f) ?? 0) >= 8)
      .sort((a, b) => (media(b) ?? 0) - (media(a) ?? 0))
      .slice(0, 10),
    [filmes]
  );
  const destaque = melhores.find((f) => f.banner_url) || filtrados.find((f) => f.banner_url) || filtrados[0];
  const quantidadeFiltros = generosEscolhidos.length + plataformasEscolhidas.length + classesEscolhidas.length;
  const buscaAtiva = Boolean(busca.trim() || quantidadeFiltros);

  function limparFiltros() {
    setGenerosEscolhidos([]);
    setPlataformasEscolhidas([]);
    setClassesEscolhidas([]);
    setBusca("");
    setOrdem("recentes");
  }

  return (
    <AppShell>
      {!carregando && destaque && !buscaAtiva && (
        <div className="mb-9 sm:mb-12">
          <HeroFilme filme={destaque} eyebrow="Um dos melhores da casa" onOpen={() => setFilmeDetail(destaque)} />
        </div>
      )}

      <section className="mb-8 sm:mb-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2 text-[var(--accent-2)]">Nosso acervo</p>
            <h1 className="page-title">Já assistimos</h1>
            <p className="mt-2 text-sm text-muted">{filmes.length} {filmes.length === 1 ? "título" : "títulos"} com a nossa história.</p>
          </div>
          <button onClick={() => setModalAberto(true)} className="btn-primary">
            <Plus size={17} /> Adicionar
          </button>
        </div>

        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Buscar no acervo</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar título, gênero ou plataforma"
              className="w-full rounded-full py-3 pl-11 pr-10 text-sm"
            />
            {busca && (
              <button onClick={() => setBusca("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted" aria-label="Limpar busca">
                <X size={16} />
              </button>
            )}
          </label>
          <button onClick={() => setFiltrosAbertos(true)} className="btn-secondary shrink-0 px-3 sm:px-4" aria-label="Abrir filtros e ordenação">
            <ListFilter size={17} />
            <span className="hidden sm:inline">Filtrar e ordenar</span>
            {quantidadeFiltros > 0 && <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] text-white">{quantidadeFiltros}</span>}
          </button>
        </div>
      </section>

      {erro && <p role="alert" className="mb-5 text-sm text-red-500">{erro}</p>}
      {carregando && (
        <div className="flex min-h-48 items-center justify-center"><span className="loading-ring" aria-label="Carregando" /></div>
      )}

      {!carregando && filmes.length === 0 && (
        <EstadoVazio
          titulo="O acervo começa aqui"
          descricao="Adicione o primeiro filme ou série que vocês assistiram e registrem as notas."
          acao={<button onClick={() => setModalAberto(true)} className="btn-primary"><Plus size={16} /> Adicionar assistido</button>}
        />
      )}

      {!carregando && filmes.length > 0 && filtrados.length === 0 && (
        <EstadoVazio
          titulo="Nenhum título encontrado"
          descricao="Tente outro termo ou limpe os filtros para rever o acervo completo."
          acao={<button onClick={limparFiltros} className="btn-secondary">Limpar busca e filtros</button>}
        />
      )}

      {!carregando && !buscaAtiva && melhores.length > 0 && (
        <section className="mb-10 sm:mb-12">
          <CabecalhoSecao titulo="Melhores da casa" descricao="Os títulos com as maiores médias de vocês dois." />
          <div className="movie-rail">
            {melhores.map((f) => <FilmeCard key={f.id} filme={f} onOpen={() => setFilmeDetail(f)} />)}
          </div>
        </section>
      )}

      {!carregando && filtrados.length > 0 && (
        <section>
          <CabecalhoSecao
            titulo={buscaAtiva ? `${filtrados.length} ${filtrados.length === 1 ? "resultado" : "resultados"}` : "Biblioteca completa"}
            descricao={buscaAtiva ? "Títulos que correspondem à sua busca e aos filtros." : "Toque em um pôster para ver detalhes ou alterar as notas."}
          />
          <div className="movie-grid">
            {filtrados.map((f) => <FilmeCard key={f.id} filme={f} onOpen={() => setFilmeDetail(f)} />)}
          </div>
        </section>
      )}

      <Modal aberto={filtrosAbertos} onClose={() => setFiltrosAbertos(false)} titulo="Filtrar e ordenar">
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Ordenar por
            <select value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} className="px-3">
              <option value="recentes">Adicionados recentemente</option>
              <option value="nota">Maiores notas</option>
              <option value="titulo">Ordem alfabética</option>
            </select>
          </label>
          <FiltroClasse criterios={criterios} classesEscolhidas={classesEscolhidas} onChange={setClassesEscolhidas} />
          <FiltroPlataforma plataformas={plataformas} selecionadas={plataformasEscolhidas} onChange={setPlataformasEscolhidas} />
          <FiltrosGenero generosEscolhidos={generosEscolhidos} onChange={setGenerosEscolhidos} />
          <div className="sticky bottom-0 flex gap-2 border-t border-border bg-card pt-4">
            <button onClick={limparFiltros} className="btn-secondary flex-1">Limpar tudo</button>
            <button onClick={() => setFiltrosAbertos(false)} className="btn-primary flex-1">Ver resultados</button>
          </div>
        </div>
      </Modal>

      <FilmeFormModal aberto={modalAberto} onClose={() => setModalAberto(false)} onCriado={carregar} status="assistido" />
      <FilmeDetailModal filme={filmeDetail} aberto={!!filmeDetail} onClose={() => setFilmeDetail(null)} onAtualizado={carregar} />
    </AppShell>
  );
}
