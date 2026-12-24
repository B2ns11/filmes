"use client";

import { useEffect, useState } from "react";
import { Check, Save, Settings2, UserRound } from "lucide-react";
import AppShell from "@/components/AppShell";
import PhotoUpload from "@/components/PhotoUpload";
import ChipsInput from "@/components/ChipsInput";
import ConfiguracaoPerfil from "@/components/ConfiguracaoPerfil";
import { useUsuario } from "@/lib/useUsuario";
import { api } from "@/lib/api";
import { GENEROS_SUGERIDOS, type Perfil } from "@/lib/types";

export default function PerfilPage() {
  const { usuario } = useUsuario();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<"perfil" | "configuracoes">("perfil");

  useEffect(() => {
    if (!usuario) return;
    setCarregando(true);
    api.buscarPerfil(usuario)
      .then(({ perfil }) => { setPerfil(perfil); setErro(null); })
      .catch((e) => setErro(e instanceof Error ? e.message : "Erro ao carregar perfil."))
      .finally(() => setCarregando(false));
  }, [usuario]);

  async function salvar() {
    if (!perfil || !usuario) return;
    setSalvando(true);
    setSalvo(false);
    setErro(null);
    try {
      const { perfil: atualizado } = await api.salvarPerfil({
        usuario,
        nome: perfil.nome,
        foto_base64: perfil.foto_base64,
        generos_favoritos: perfil.generos_favoritos,
        generos_evitar: perfil.generos_evitar,
        preferencias_extra: perfil.preferencias_extra,
      });
      setPerfil(atualizado);
      setSalvo(true);
      setTimeout(() => setSalvo(false), 2500);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao salvar perfil.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <AppShell>
      <section className="mb-7 mt-3 sm:mb-10 sm:mt-6">
        <p className="eyebrow mb-3 text-[var(--accent-2)]">Seu gosto, suas regras</p>
        <h1 className="page-title">Meu perfil</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">Estas preferências ajudam a IA a entender o que combina com cada um — e o que funciona para vocês dois.</p>
      </section>

      <div className="mb-8 inline-flex rounded-full border border-border bg-surface-alt p-1" role="tablist" aria-label="Seções do perfil">
        <button
          role="tab"
          aria-selected={abaAtiva === "perfil"}
          onClick={() => setAbaAtiva("perfil")}
          className="flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold sm:text-sm"
          style={{ background: abaAtiva === "perfil" ? "var(--ink)" : "transparent", color: abaAtiva === "perfil" ? "var(--surface)" : "var(--muted)" }}
        ><UserRound size={15} /> Preferências</button>
        <button
          role="tab"
          aria-selected={abaAtiva === "configuracoes"}
          onClick={() => setAbaAtiva("configuracoes")}
          className="flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold sm:text-sm"
          style={{ background: abaAtiva === "configuracoes" ? "var(--ink)" : "transparent", color: abaAtiva === "configuracoes" ? "var(--surface)" : "var(--muted)" }}
        ><Settings2 size={15} /> Avaliações</button>
      </div>

      {erro && <p role="alert" className="mb-5 text-sm text-red-500">{erro}</p>}
      {carregando ? (
        <div className="flex min-h-48 items-center justify-center"><span className="loading-ring" aria-label="Carregando" /></div>
      ) : !perfil ? null : abaAtiva === "perfil" ? (
        <div className="max-w-3xl">
          <div className="border-b border-border pb-7"><PhotoUpload valor={perfil.foto_base64} onChange={(v) => setPerfil({ ...perfil, foto_base64: v })} /></div>
          <div className="flex flex-col gap-7 py-7">
            <label className="flex flex-col gap-2 text-sm font-medium">Como você quer ser chamado
              <input value={perfil.nome} onChange={(e) => setPerfil({ ...perfil, nome: e.target.value })} className="max-w-xl px-3" />
            </label>
            <div className="flex flex-col gap-3 border-t border-border pt-7">
              <div><h2 className="font-display text-base font-semibold">Gêneros favoritos</h2><p className="mt-1 text-xs text-muted">Aquilo que quase sempre ganha seu play.</p></div>
              <ChipsInput valores={perfil.generos_favoritos} onChange={(v) => setPerfil({ ...perfil, generos_favoritos: v })} sugestoes={GENEROS_SUGERIDOS} placeholder="Digite e aperte Enter, ou escolha abaixo" />
            </div>
            <div className="flex flex-col gap-3 border-t border-border pt-7">
              <div><h2 className="font-display text-base font-semibold">Gêneros que eu evito</h2><p className="mt-1 text-xs text-muted">O que não costuma combinar com o seu momento.</p></div>
              <ChipsInput valores={perfil.generos_evitar} onChange={(v) => setPerfil({ ...perfil, generos_evitar: v })} sugestoes={GENEROS_SUGERIDOS} placeholder="Digite e aperte Enter, ou escolha abaixo" />
            </div>
            <label className="flex flex-col gap-2 border-t border-border pt-7 text-sm font-medium">Outras preferências
              <span className="text-xs font-normal leading-relaxed text-muted">Atores, diretores, temas, ritmo, disposição do momento — vale tudo.</span>
              <textarea value={perfil.preferencias_extra} onChange={(e) => setPerfil({ ...perfil, preferencias_extra: e.target.value })} rows={5} className="resize-none p-3" placeholder="Ex.: gosto de finais surpreendentes e filmes leves depois de um dia puxado..." />
            </label>
          </div>
          <div className="flex items-center gap-3 border-t border-border py-4">
            <button onClick={salvar} disabled={salvando} className="btn-primary"><Save size={16} />{salvando ? "Salvando..." : "Salvar alterações"}</button>
            {salvo && <span role="status" className="inline-flex items-center gap-1.5 text-sm text-green-600"><Check size={15} /> Salvo</span>}
          </div>
        </div>
      ) : (
        <div className="max-w-3xl"><ConfiguracaoPerfil perfil={perfil} onAtualizado={() => {
          if (usuario) api.buscarPerfil(usuario).then(({ perfil }) => setPerfil(perfil)).catch(() => {});
        }} /></div>
      )}
    </AppShell>
  );
}
