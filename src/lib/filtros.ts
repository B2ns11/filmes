import type { Filme } from "./types";

export function normalizarTexto(valor: unknown): string {
  return String(valor ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Separa campos que trazem mais de um gênero ou serviço no mesmo texto. */
export function separarValores(valor: string | null | undefined): string[] {
  if (!valor) return [];
  return valor
    .split(/\s*(?:,|;|\||\/|&|\s+e\s+|\s+ou\s+)\s*/i)
    .map((item) => item.trim())
    .filter(Boolean);
}

function equivalentesGenero(valor: string): Set<string> {
  const normalizado = normalizarTexto(valor);
  const equivalentes = new Set(normalizado ? [normalizado] : []);
  const aliases: Record<string, string[]> = {
    acao: ["action"],
    aventura: ["adventure"],
    animacao: ["animation"],
    comedia: ["comedy"],
    documentario: ["documentary", "docuseries"],
    drama: ["drama"],
    fantasia: ["fantasy"],
    "ficcao cientifica": ["science fiction", "sci fi", "scifi"],
    misterio: ["mystery"],
    romance: ["romance"],
    suspense: ["thriller"],
    terror: ["horror"],
  };

  for (const [canonico, nomes] of Object.entries(aliases)) {
    if (normalizado === canonico || nomes.includes(normalizado)) {
      equivalentes.add(canonico);
      nomes.forEach((nome) => equivalentes.add(nome));
    }
  }
  return equivalentes;
}

export function correspondeGenero(
  campo: string | null | undefined,
  selecionados: string[]
): boolean {
  if (selecionados.length === 0) return true;
  const valores = separarValores(campo).flatMap((item) => [...equivalentesGenero(item)]);
  if (valores.length === 0 && campo) valores.push(...equivalentesGenero(campo));

  return selecionados.some((selecionado) => {
    const alvos = equivalentesGenero(selecionado);
    return valores.some((valor) =>
      [...alvos].some((alvo) => valor === alvo || valor.includes(alvo) || alvo.includes(valor))
    );
  });
}

function normalizarPlataforma(valor: string): string {
  const normalizado = normalizarTexto(valor);
  if (["amazon prime", "amazon prime video", "prime", "prime video"].includes(normalizado)) {
    return "prime video";
  }
  if (["disney", "disney plus"].includes(normalizado)) return "disney plus";
  if (["hbo", "hbo max", "max"].includes(normalizado)) return "max";
  return normalizado;
}

export function correspondePlataforma(
  campo: string | null | undefined,
  selecionadas: string[]
): boolean {
  if (selecionadas.length === 0) return true;
  const valores = separarValores(campo).map(normalizarPlataforma).filter(Boolean);
  if (valores.length === 0 && campo) valores.push(normalizarPlataforma(campo));

  return selecionadas.some((selecionada) => {
    const alvo = normalizarPlataforma(selecionada);
    return valores.some((valor) => valor === alvo || valor.includes(alvo) || alvo.includes(valor));
  });
}

export function opcoesDeValores(
  filmes: Pick<Filme, "genero" | "plataforma">[],
  campo: "genero" | "plataforma"
): string[] {
  const opcoes = new Map<string, string>();
  for (const filme of filmes) {
    for (const valor of separarValores(filme[campo])) {
      const chave = campo === "plataforma" ? normalizarPlataforma(valor) : normalizarTexto(valor);
      if (chave && !opcoes.has(chave)) opcoes.set(chave, valor);
    }
  }
  return [...opcoes.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function contemTermo(termo: string, ...valores: (string | null | undefined)[]): boolean {
  const alvo = normalizarTexto(termo);
  if (!alvo) return true;
  return valores.some((valor) => normalizarTexto(valor).includes(alvo));
}
