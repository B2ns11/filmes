import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { extrairTitulosDaImagem } from "@/lib/gemini";
import { deduplicarPorTitulo, normalizarTitulo } from "@/lib/titulos";

export const maxDuration = 60;

/**
 * Primeira etapa do lote: lê o print e devolve os títulos encontrados.
 *
 * Fica separado da inserção para o cliente conseguir mandar os filmes em
 * blocos pequenos e mostrar o progresso, em vez de segurar tudo numa
 * requisição só.
 */
export async function POST(req: NextRequest) {
  try {
    const { imagem, projetoId } = await req.json();

    if (!imagem || typeof imagem !== "string") {
      return NextResponse.json({ error: "Envie o print da lista." }, { status: 400 });
    }

    const encontrados = await extrairTitulosDaImagem(imagem);
    if (encontrados.length === 0) {
      return NextResponse.json(
        {
          error:
            "A IA não encontrou nenhum filme nesse print. Tenta uma imagem mais nítida.",
        },
        { status: 422 }
      );
    }

    // A IA pode devolver o mesmo título mais de uma vez no mesmo print.
    const unicos = deduplicarPorTitulo(encontrados, (f) => f.titulo);
    const duplicadosNoPrint = encontrados.length - unicos.length;

    // Não repetir o que já está no projeto (ou na lista geral, se não for de projeto).
    const consulta = supabaseAdmin().from("filmes").select("titulo");
    const { data: existentes, error } = projetoId
      ? await consulta.eq("projeto_id", projetoId)
      : await consulta.is("projeto_id", null);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const jaTem = new Set(
      (existentes ?? []).map((f: { titulo: string }) => normalizarTitulo(f.titulo))
    );

    return NextResponse.json({
      // Cada item leva { titulo, prioridade } — a prioridade vem da bolinha
      // colorida do print e segue junto até a inserção.
      filmes: unicos.filter((f) => !jaTem.has(normalizarTitulo(f.titulo))),
      repetidos: unicos
        .filter((f) => jaTem.has(normalizarTitulo(f.titulo)))
        .map((f) => f.titulo),
      duplicadosNoPrint,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
