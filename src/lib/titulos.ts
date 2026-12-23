export function limparTitulo(titulo: string): string {
  return titulo.trim().replace(/\s+/g, " ");
}

/**
 * Chave tolerante a caixa, acentos, pontuação e espaços diferentes.
 * Ex.: "O Poderoso Chefão", "o poderoso chefao" e "O-Poderoso-Chefão"
 * passam a ser reconhecidos como o mesmo título.
 */
export function normalizarTitulo(titulo: string): string {
  return limparTitulo(titulo)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

export function deduplicarPorTitulo<T>(
  itens: T[],
  obterTitulo: (item: T) => string
): T[] {
  const vistos = new Set<string>();

  return itens.filter((item) => {
    const chave = normalizarTitulo(obterTitulo(item));
    if (!chave || vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
}

export function notaValida(valor: unknown): boolean {
  return (
    valor === null ||
    (typeof valor === "number" &&
      Number.isFinite(valor) &&
      valor >= 0 &&
      valor <= 10)
  );
}

export function ehConflitoDeUnicidade(erro: unknown): boolean {
  return (
    typeof erro === "object" &&
    erro !== null &&
    "code" in erro &&
    (erro as { code?: unknown }).code === "23505"
  );
}
