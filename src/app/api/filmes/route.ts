import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import {
  ehConflitoDeUnicidade,
  limparTitulo,
  normalizarTitulo,
  notaValida,
} from "@/lib/titulos";

export async function GET(req: NextRequest) {
  try {
    const status = req.nextUrl.searchParams.get("status");
    const projetoId = req.nextUrl.searchParams.get("projetoId");
    const db = supabaseAdmin();

    let query = db.from("filmes").select("*").order("criado_em", { ascending: false });
    if (status) {
      query = query.eq("status", status);
    }
    if (projetoId) {
      query = query.eq("projeto_id", projetoId);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ filmes: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.titulo || typeof body.titulo !== "string") {
      return NextResponse.json({ error: "Título é obrigatório." }, { status: 400 });
    }

    const titulo = limparTitulo(body.titulo);
    if (!normalizarTitulo(titulo)) {
      return NextResponse.json(
        { error: "O título precisa conter letras ou números." },
        { status: 400 }
      );
    }

    for (const campo of ["nota_brunno", "nota_paloma"] as const) {
      if (campo in body && !notaValida(body[campo])) {
        return NextResponse.json(
          { error: "As notas precisam ser números entre 0 e 10, ou ficar em branco." },
          { status: 400 }
        );
      }
    }

    const db = supabaseAdmin();
    const projetoId = body.projeto_id || null;
    const consulta = db.from("filmes").select("id, titulo");
    const { data: existentes, error: erroBusca } = projetoId
      ? await consulta.eq("projeto_id", projetoId)
      : await consulta.is("projeto_id", null);

    if (erroBusca) {
      return NextResponse.json({ error: erroBusca.message }, { status: 500 });
    }

    const chave = normalizarTitulo(titulo);
    const duplicado = (existentes || []).find(
      (filme: { titulo: string }) => normalizarTitulo(filme.titulo) === chave
    );

    if (duplicado) {
      return NextResponse.json(
        {
          error: `"${duplicado.titulo}" já está cadastrado nesta lista.`,
          duplicado: true,
          filme: duplicado,
        },
        { status: 409 }
      );
    }

    const { data, error } = await db
      .from("filmes")
      .insert({
        titulo,
        categoria: body.categoria || "Filme",
        genero: body.genero || "",
        plataforma: body.plataforma || "",
        status: body.status || "para_assistir",
        origem: body.origem || "usuario",
        indicado_por: body.indicado_por || null,
        nota_brunno: body.nota_brunno ?? null,
        nota_paloma: body.nota_paloma ?? null,
        projeto_id: projetoId,
        sinopse: body.sinopse || null,
        ano: body.ano || null,
        fase: body.fase || null,
        prioridade: body.prioridade || null,
        link_streaming: body.link_streaming || null,
        banner_url: body.banner_url || null,
      })
      .select()
      .single();

    if (error) {
      if (ehConflitoDeUnicidade(error)) {
        return NextResponse.json(
          { error: "Este título já está cadastrado nesta lista.", duplicado: true },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ filme: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
