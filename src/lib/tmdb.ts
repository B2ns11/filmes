import { correspondeGenero, normalizarTexto, separarValores } from "./filtros";

/**
 * Busca de pôsteres no TMDB (themoviedb.org).
 *
 * A imagem NÃO vem da IA de propósito: modelo de linguagem inventa URL, e um
 * link inventado vira card quebrado. O TMDB devolve o pôster oficial da obra.
 */

const BASE = "https://api.themoviedb.org/3";
const IMAGEM = "https://image.tmdb.org/t/p/w500";

interface ResultadoTMDB {
  id?: number;
  media_type?: string;
  poster_path: string | null;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  popularity?: number;
  genre_ids?: number[];
  overview?: string;
}

export interface ContextoBuscaTMDB {
  categoria?: string | null;
  genero?: string | null;
  sinopse?: string | null;
  fase?: string | null;
  plataforma?: string | null;
  titulosAlternativos?: (string | null | undefined)[];
}

const normalizar = (texto: string) => normalizarTexto(texto).replace(/\s/g, "");

function anoDoResultado(resultado: ResultadoTMDB): number | null {
  const data = resultado.release_date || resultado.first_air_date;
  if (!data) return null;
  const ano = Number(data.slice(0, 4));
  return Number.isFinite(ano) ? ano : null;
}

/** A API aceita a chave v3 na query string ou o token v4 no header. */
function montarRequisicao(chave: string, caminho: string, params: URLSearchParams) {
  const ehTokenV4 = chave.startsWith("eyJ");
  if (!ehTokenV4) params.set("api_key", chave);

  return {
    url: `${BASE}${caminho}?${params.toString()}`,
    init: ehTokenV4
      ? { headers: { Authorization: `Bearer ${chave}` } }
      : undefined,
  };
}

const GENEROS_TMDB: Record<number, string> = {
  28: "Ação", 12: "Aventura", 16: "Animação", 35: "Comédia", 80: "Crime",
  99: "Documentário", 18: "Drama", 10751: "Família", 14: "Fantasia", 36: "História",
  27: "Terror", 10402: "Musical", 9648: "Mistério", 10749: "Romance",
  878: "Ficção Científica", 53: "Thriller", 10752: "Guerra", 37: "Faroeste",
  10759: "Ação e Aventura", 10762: "Infantil", 10763: "Notícias", 10764: "Reality",
  10765: "Ficção Científica e Fantasia", 10766: "Novela", 10767: "Talk Show",
  10768: "Guerra e Política",
};

const PALAVRAS_COMUNS = new Set([
  "sobre", "depois", "quando", "entre", "contra", "durante", "atraves", "mesmo",
  "ainda", "muito", "uma", "para", "com", "seu", "sua", "que", "the", "and", "with",
  "from", "their", "this", "they", "estao", "esta", "ser", "das", "dos", "por",
]);

function tokensRelevantes(texto: string | null | undefined): Set<string> {
  return new Set(
    normalizarTexto(texto)
      .split(" ")
      .filter((token) => token.length >= 4 && !PALAVRAS_COMUNS.has(token))
  );
}

function pontuarSinopse(contexto: ContextoBuscaTMDB, resultado: ResultadoTMDB): number {
  const esperados = tokensRelevantes(contexto.sinopse);
  const recebidos = tokensRelevantes(resultado.overview);
  if (esperados.size < 3 || recebidos.size < 3) return 0;
  const comuns = [...esperados].filter((token) => recebidos.has(token)).length;
  return Math.min(30, comuns * 6);
}

/** Escolhe o resultado que melhor casa com todos os dados disponíveis. */
function melhorResultado(
  resultados: ResultadoTMDB[],
  titulo: string,
  ano?: number | null,
  contexto: ContextoBuscaTMDB = {}
): ResultadoTMDB | null {
  const comPoster = resultados.filter((resultado) =>
    resultado.poster_path && resultado.media_type !== "person"
  );
  if (comPoster.length === 0) return null;

  const alvos = [titulo, ...(contexto.titulosAlternativos || [])]
    .filter((valor): valor is string => typeof valor === "string" && Boolean(valor.trim()))
    .map(normalizar)
    .filter(Boolean);
  const categoria = normalizarTexto(contexto.categoria);
  const tipoEsperado = /serie|minisserie|reality|novela/.test(categoria)
    ? "tv"
    : categoria === "filme" ? "movie" : null;
  const generosEscolhidos = separarValores(contexto.genero);

  const pontuar = (resultado: ResultadoTMDB) => {
    const nomes = [resultado.title, resultado.name, resultado.original_title, resultado.original_name]
      .filter((nome): nome is string => typeof nome === "string" && Boolean(nome.trim()))
      .map(normalizar);
    let pontos = 0;

    for (const nome of nomes) {
      for (const alvo of alvos) {
        if (nome === alvo) pontos = Math.max(pontos, 110);
        else if (nome.length >= 4 && alvo.length >= 4 && (nome.includes(alvo) || alvo.includes(nome))) {
          pontos = Math.max(pontos, 55);
        }
      }
    }

    if (tipoEsperado && resultado.media_type) {
      pontos += resultado.media_type === tipoEsperado ? 45 : -55;
    }

    if (ano) {
      const anoResultado = anoDoResultado(resultado);
      if (anoResultado === ano) pontos += 65;
      else if (anoResultado && Math.abs(anoResultado - ano) === 1) pontos += 20;
      else if (anoResultado) pontos -= Math.min(45, Math.abs(anoResultado - ano) * 8);
    }

    if (generosEscolhidos.length > 0) {
      const generosResultado = (resultado.genre_ids || []).map((id) => GENEROS_TMDB[id]).filter(Boolean);
      pontos += correspondeGenero(generosResultado.join(", "), generosEscolhidos) ? 45 : -18;
    }

    pontos += pontuarSinopse(contexto, resultado);
    if (contexto.fase && normalizarTexto(resultado.overview).includes(normalizarTexto(contexto.fase))) {
      pontos += 12;
    }

    // Popularidade só desempata; não substitui as evidências de identidade.
    pontos += Math.min(resultado.popularity ?? 0, 100) / 100;
    return pontos;
  };

  const ordenados = [...comPoster].sort((a, b) => pontuar(b) - pontuar(a));
  const escolhido = ordenados[0];
  return escolhido && pontuar(escolhido) >= 40 ? escolhido : null;
}

async function buscarResultados(chave: string, titulo: string): Promise<ResultadoTMDB[]> {
  const params = new URLSearchParams({
    query: titulo,
    language: "pt-BR",
    include_adult: "false",
  });
  const { url, init } = montarRequisicao(chave, "/search/multi", params);
  const res = await fetch(url, init);
  if (!res.ok) {
    console.error(`TMDB respondeu ${res.status} para "${titulo}"`);
    return [];
  }
  const { results } = (await res.json()) as { results?: ResultadoTMDB[] };
  return Array.isArray(results) ? results : [];
}

async function localizarResultado(
  titulo: string,
  ano?: number | null,
  contexto: ContextoBuscaTMDB = {}
): Promise<ResultadoTMDB | null> {
  const chave = process.env.TMDB_API_KEY;
  if (!chave || !titulo.trim()) return null;

  const titulos = [titulo, ...(contexto.titulosAlternativos || [])]
    .filter((valor): valor is string => typeof valor === "string" && Boolean(valor.trim()))
    .map((valor) => valor.trim());
  const unicos = [...new Map(titulos.map((valor) => [normalizar(valor), valor])).values()].slice(0, 3);
  const lotes = await Promise.all(unicos.map((valor) => buscarResultados(chave, valor)));
  const resultados = new Map<string, ResultadoTMDB>();

  for (const resultado of lotes.flat()) {
    const nome = resultado.title || resultado.name || resultado.original_title || resultado.original_name || "";
    const chaveResultado = resultado.id
      ? `${resultado.media_type || "obra"}:${resultado.id}`
      : `${normalizar(nome)}:${anoDoResultado(resultado) || "sem-ano"}`;
    if (!resultados.has(chaveResultado)) resultados.set(chaveResultado, resultado);
  }

  return melhorResultado([...resultados.values()], titulo, ano, contexto);
}

export interface DadosTMDB {
  poster: string | null;
  link: string | null;
  plataformas: string[];
}

const VAZIO: DadosTMDB = { poster: null, link: null, plataformas: [] };

interface ProvedoresBR {
  link?: string;
  flatrate?: { provider_name?: string }[];
}

/** Onde assistir no Brasil, direto do catálogo do TMDB/JustWatch. */
async function buscarProvedores(
  chave: string,
  tipo: string,
  id: number
): Promise<{ link: string | null; plataformas: string[] }> {
  try {
    const { url, init } = montarRequisicao(
      chave,
      `/${tipo}/${id}/watch/providers`,
      new URLSearchParams()
    );
    const res = await fetch(url, init);
    if (!res.ok) return { link: null, plataformas: [] };

    const { results } = (await res.json()) as { results?: Record<string, ProvedoresBR> };
    const br = results?.BR;
    if (!br) return { link: null, plataformas: [] };

    return {
      link: br.link || null,
      plataformas: (br.flatrate ?? [])
        .map((provedor) => provedor.provider_name)
        .filter((nome): nome is string => typeof nome === "string" && nome.length > 0),
    };
  } catch {
    return { link: null, plataformas: [] };
  }
}

/** Pôster, link de "onde assistir" e plataformas do título no Brasil. */
export async function buscarDadosTMDB(
  titulo: string,
  ano?: number | null,
  contexto: ContextoBuscaTMDB = {}
): Promise<DadosTMDB> {
  const chave = process.env.TMDB_API_KEY;
  if (!chave || !titulo.trim()) return VAZIO;

  try {
    const escolhido = await localizarResultado(titulo, ano, contexto);
    if (!escolhido) return VAZIO;
    const poster = escolhido.poster_path ? `${IMAGEM}${escolhido.poster_path}` : null;

    const tipo = escolhido.media_type === "tv" ? "tv" : "movie";
    if (!escolhido.id || escolhido.media_type === "person") {
      return { poster, link: null, plataformas: [] };
    }

    const { link, plataformas } = await buscarProvedores(chave, tipo, escolhido.id);
    return { poster, link, plataformas };
  } catch (erro) {
    console.error(`Erro ao buscar "${titulo}" no TMDB:`, erro);
    return VAZIO;
  }
}

/** Busca somente a capa, sem chamadas extras de provedores de streaming. */
export async function buscarCapaTMDB(
  titulo: string,
  ano?: number | null,
  contexto: ContextoBuscaTMDB = {}
): Promise<string | null> {
  try {
    const escolhido = await localizarResultado(titulo, ano, contexto);
    return escolhido?.poster_path ? `${IMAGEM}${escolhido.poster_path}` : null;
  } catch (erro) {
    console.error(`Erro ao buscar capa de "${titulo}" no TMDB:`, erro);
    return null;
  }
}

export function buscarVariosTMDB(
  filmes: { titulo: string; ano?: number | null }[]
): Promise<DadosTMDB[]> {
  return Promise.all(filmes.map((filme) => buscarDadosTMDB(filme.titulo, filme.ano)));
}

/** Só o pôster. Usado pelo script de backfill (`npm run posters`). */
export async function buscarPoster(
  titulo: string,
  ano?: number | null
): Promise<string | null> {
  return (await buscarDadosTMDB(titulo, ano)).poster;
}
