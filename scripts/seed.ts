/**
 * Migra os dados da planilha original (já convertidos para JSON em /data)
 * para o banco Supabase. Pode ser executado novamente sem recriar títulos.
 *
 * Uso: npm run seed
 */
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import assistidos from "../data/seed-assistidos.json";
import assistir from "../data/seed-assistir.json";
import { deduplicarPorTitulo, normalizarTitulo } from "../src/lib/titulos";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error(
    "Faltam SUPABASE_URL e/ou SUPABASE_SERVICE_ROLE_KEY no .env.local. Configure antes de rodar o seed."
  );
  process.exit(1);
}

const db = createClient(url, key);

async function main() {
  const { data: existentes, error: erroBusca } = await db.from("filmes").select("titulo");
  if (erroBusca) throw erroBusca;

  const jaTem = new Set(
    (existentes || []).map((f: { titulo: string }) => normalizarTitulo(f.titulo))
  );

  async function importar<T extends { titulo: string }>(linhas: T[], descricao: string) {
    const unicos = deduplicarPorTitulo(linhas, (f) => f.titulo);
    const novos = unicos.filter((f) => !jaTem.has(normalizarTitulo(f.titulo)));

    console.log(
      `${descricao}: ${novos.length} novo(s), ${linhas.length - novos.length} ignorado(s) por repetição.`
    );

    if (novos.length === 0) return;

    const { error } = await db.from("filmes").insert(novos);
    if (error) throw error;
    novos.forEach((f) => jaTem.add(normalizarTitulo(f.titulo)));
  }

  await importar(assistidos, "Títulos já assistidos");
  await importar(assistir, "Títulos da lista para assistir");

  console.log("Pronto! Dados da planilha importados sem duplicar títulos.");
}

main().catch((err) => {
  console.error("Erro ao migrar dados:", err.message || err);
  process.exit(1);
});
