import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { preencherDadosVariosFilmes, CotaDiariaEsgotada } from "@/lib/gemini";
import { buscarVariosTMDB } from "@/lib/tmdb";
import {
  deduplicarPorTitulo,
  ehConflitoDeUnicidade,
  normalizarTitulo,
} from "@/lib/titulos";
import type { Filme, Prioridade } from "@/lib/types";

function ehPrioridade(v: unknown): v is Prioridade {
  return v === "obrigatorio" || v === "recomendado" || v === "pular";
}

export const maxDuration = 60;

/** Teto por requisição: o cliente manda o print em blocos deste tamanho. */
export const MAX_POR_BLOCO = 5;

/**
 * Segunda etapa do lote: recebe um bloco de títulos, preenche todos numa
 * ÚNICA chamada à IA e insere somente os que ainda não existem.
 */
export async function POST(req: NextRequest) {
  try {
    const { filmes, projetoId } = await req.json();

    if (!Array.isArray(filmes) || filmes.length === 0) {
      return NextResponse.json({ error: "Nenhum filme recebido." }, { status: 400 });
    }
    if (filmes.length > MAX_POR_BLOCO) {
      return NextResponse.json(
        { error: `Envie no máximo ${MAX_POR_BLOCO} filmes por vez.` },
        { status: 400 }
      );
    }

    const limposBrutos = filmes
      .filter(
        (f: unknown): f is { titulo: string; prioridade?: unknown } =>
          typeof f === "object" &&
          f !== null &&
          typeof (f as { titulo?: unknown }).titulo === "string" &&
          (f as { titulo: string }).titulo.trim().length > 0
      )
      .map((f) => ({
        titulo: f.titulo.trim().replace(/\s+/g, " "),
        prioridade: ehPrioridade(f.prioridade) ? f.prioridade : null,
      }));

    const limpos = deduplicarPorTitulo(limposBrutos, (f) => f.titulo);
    const duplicadosNoBloco = limposBrutos.length - limpos.length;

    if (limpos.length === 0) {
      return NextResponse.json({ error: "Nenhum título válido." }, { status: 400 });
    }

    // Confere de novo na etapa da gravação: a primeira consulta e esta requisição
    // podem estar separadas por vários segundos, e blocos podem ser reenviados.
    const db = supabaseAdmin();
    const consulta = db.from("filmes").select("titulo");
    const { data: existentes, error: erroBusca } = projetoId
      ? await consulta.eq("projeto_id", projetoId)
      : await consulta.is("projeto_id", null);

    if (erroBusca) {
      return NextResponse.json({ error: erroBusca.message }, { status: 500 });
    }

    const jaTem = new Set(
      (existentes || []).map((f: { titulo: string }) => normalizarTitulo(f.titulo))
    );
    const novos = limpos.filter((f) => !jaTem.has(normalizarTitulo(f.titulo)));
    const repetidos = limpos
      .filter((f) => jaTem.has(normalizarTitulo(f.titulo)))
      .map((f) => f.titulo);

    if (novos.length === 0) {
      return NextResponse.json({
        filmes: [],
        repetidos,
        duplicadosNoBloco,
        semDados: [],
        semPoster: [],
      });
    }

    // Se a IA falhar no bloco, os filmes ainda entram só com o título em vez de
    // sumirem do lote — MENOS quando a cota do dia acabou: aí nenhum bloco
    // seguinte teria dados, e insistir só encheria o projeto de filme vazio.
    let dados: Awaited<ReturnType<typeof preencherDadosVariosFilmes>>;
    try {
      dados = await preencherDadosVariosFilmes(novos.map((f) => f.titulo));
    } catch (e) {
      if (e instanceof CotaDiariaEsgotada) {
        return NextResponse.json(
          { error: e.message, cotaEsgotada: true },
          { status: 429 }
        );
      }
      console.error("Falha ao preencher bloco:", e);
      dados = novos.map(() => null);
    }

    // Pôster e link vêm do TMDB (não da IA) e são buscados todos em paralelo.
    const tmdb = await buscarVariosTMDB(
      novos.map((f, i) => ({ titulo: f.titulo, ano: dados[i]?.ano ?? null }))
    );

    const linhas = novos.map((f, i) => ({
      titulo: f.titulo,
      categoria: "Filme",
      genero: dados[i]?.genero || "",
      plataforma: dados[i]?.plataforma || tmdb[i].plataformas[0] || "",
      status: "para_assistir",
      origem: "ia",
      projeto_id: projetoId || null,
      sinopse: dados[i]?.sinopse || null,
      ano: dados[i]?.ano ?? null,
      fase: dados[i]?.fase || null,
      // Link direto da IA quando ela tem; senão a página "onde assistir" do
      // TMDB, que é dado real e sempre existe se o título está em catálogo.
      link_streaming: dados[i]?.link_streaming || tmdb[i].link,
      banner_url: tmdb[i].poster,
      prioridade: f.prioridade,
    }));

    // Inserções individuais permitem ignorar apenas um conflito de unicidade,
    // sem descartar os outros títulos do bloco. O índice do banco cobre corridas
    // entre duas requisições que passem pela conferência ao mesmo tempo.
    const inseridos: Filme[] = [];
    const repetidosNaInsercao = [...repetidos];

    for (const linha of linhas) {
      const { data, error } = await db.from("filmes").insert(linha).select().single();
      if (error) {
        if (ehConflitoDeUnicidade(error)) {
          repetidosNaInsercao.push(linha.titulo);
          continue;
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      inseridos.push(data as Filme);
    }

    const chavesInseridas = new Set(inseridos.map((f) => normalizarTitulo(f.titulo)));

    return NextResponse.json({
      filmes: inseridos,
      repetidos: repetidosNaInsercao,
      duplicadosNoBloco,
      semDados: novos
        .filter(
          (f, i) => chavesInseridas.has(normalizarTitulo(f.titulo)) && !dados[i]
        )
        .map((f) => f.titulo),
      semPoster: novos
        .filter(
          (f, i) => chavesInseridas.has(normalizarTitulo(f.titulo)) && !tmdb[i].poster
        )
        .map((f) => f.titulo),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
