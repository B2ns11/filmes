import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import {
  ehConflitoDeUnicidade,
  limparTitulo,
  normalizarTitulo,
  notaValida,
} from "@/lib/titulos";

const CAMPOS_PERMITIDOS = [
  "titulo",
  "categoria",
  "genero",
  "plataforma",
  "status",
  "indicado_por",
  "motivo_ia",
  "nota_brunno",
  "nota_paloma",
  "sinopse",
  "ano",
  "fase",
  "prioridade",
  "link_streaming",
  "banner_url",
] as const;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const db = supabaseAdmin();

    for (const campo of ["nota_brunno", "nota_paloma"] as const) {
      if (campo in body && !notaValida(body[campo])) {
        return NextResponse.json(
          { error: "As notas precisam ser números entre 0 e 10, ou ficar em branco." },
          { status: 400 }
        );
      }
    }

    if ("titulo" in body) {
      if (typeof body.titulo !== "string" || !body.titulo.trim()) {
        return NextResponse.json({ error: "Título é obrigatório." }, { status: 400 });
      }

      const titulo = limparTitulo(body.titulo);
      if (!normalizarTitulo(titulo)) {
        return NextResponse.json(
          { error: "O título precisa conter letras ou números." },
          { status: 400 }
        );
      }

      const { data: atual, error: erroAtual } = await db
        .from("filmes")
        .select("id, projeto_id")
        .eq("id", id)
        .single();

      if (erroAtual) {
        return NextResponse.json({ error: erroAtual.message }, { status: 500 });
      }

      const consulta = db.from("filmes").select("id, titulo").neq("id", id);
      const { data: existentes, error: erroBusca } = atual.projeto_id
        ? await consulta.eq("projeto_id", atual.projeto_id)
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
          },
          { status: 409 }
        );
      }

      body.titulo = titulo;
    }

    const update: Record<string, unknown> = { atualizado_em: new Date().toISOString() };
    for (const campo of CAMPOS_PERMITIDOS) {
      if (campo in body) update[campo] = body[campo];
    }

    const { data, error } = await db
      .from("filmes")
      .update(update)
      .eq("id", id)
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
    return NextResponse.json({ filme: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = supabaseAdmin();
    const { error } = await db.from("filmes").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
