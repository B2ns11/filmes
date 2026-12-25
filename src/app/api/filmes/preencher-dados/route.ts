import { preencherDadosFilme, refinarIdentificacaoCapa } from "@/lib/gemini";
import { buscarCapaTMDB, buscarDadosTMDB } from "@/lib/tmdb";

function textoOpcional(valor: unknown, limite = 500): string | null {
  return typeof valor === "string" && valor.trim() ? valor.trim().slice(0, limite) : null;
}

export async function POST(req: Request) {
  const body = await req.json();
  const { titulo, ano, apenasCapa } = body;

  if (typeof titulo !== "string" || !titulo.trim()) {
    return Response.json({ error: "Título obrigatório" }, { status: 400 });
  }

  try {
    const anoValido = typeof ano === "number" && Number.isFinite(ano) ? ano : null;

    if (apenasCapa === true) {
      const contexto = {
        titulo: titulo.trim(),
        ano: anoValido,
        categoria: textoOpcional(body.categoria, 80),
        genero: textoOpcional(body.genero, 300),
        plataforma: textoOpcional(body.plataforma, 200),
        sinopse: textoOpcional(body.sinopse, 1200),
        fase: textoOpcional(body.fase, 200),
      };
      const identificacao = await refinarIdentificacaoCapa(contexto);
      const poster = await buscarCapaTMDB(
        contexto.titulo,
        contexto.ano ?? identificacao?.ano,
        {
          ...contexto,
          categoria: contexto.categoria || identificacao?.categoria,
          titulosAlternativos: [identificacao?.tituloBusca, identificacao?.tituloOriginal],
        }
      );
      return Response.json({ dados: { banner_url: poster } }, { status: 200 });
    }

    const dados = await preencherDadosFilme(titulo);
    // Pôster e "onde assistir" vêm do TMDB; a IA não gera URL de imagem.
    const tmdb = await buscarDadosTMDB(titulo, dados.ano);

    return Response.json(
      {
        dados: {
          ...dados,
          link_streaming: dados.link_streaming || tmdb.link || "",
          plataforma: dados.plataforma || tmdb.plataformas[0] || "",
          banner_url: tmdb.poster,
        },
      },
      { status: 200 }
    );
  } catch (erro) {
    console.error(erro);
    return Response.json(
      { error: apenasCapa === true ? "Erro ao buscar a capa" : "Erro ao preencher dados com IA" },
      { status: 500 }
    );
  }
}
