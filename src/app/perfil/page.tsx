"use client";

import { useEffect, useState } from "react";
import { Check, Save, Settings2, Star, UserRound } from "lucide-react";
import AppShell from "@/components/AppShell";
import PhotoUpload from "@/components/PhotoUpload";
import ChipsInput from "@/components/ChipsInput";
import ConfiguracaoPerfil from "@/components/ConfiguracaoPerfil";
import AvaliacoesPendentes from "@/components/AvaliacoesPendentes";
import { useEstadoAba, useUsuario } from "@/lib/useUsuario";
import { api } from "@/lib/api";
import { GENEROS_SUGERIDOS, type Filme, type Perfil, type Usuario } from "@/lib/types";

type AbaPerfil = "avaliar" | "perfil" | "configuracoes";

export default function PerfilPage() {
  const { usuario } = useUsuario();
  return <AppShell>{usuario ? <PerfilConteudo key={usuario} usuario={usuario} /> : null}</AppShell>;
}

function PerfilConteudo({ usuario }: { usuario: Usuario }) {
  const [perfil, setPerfil] = useEstadoAba<Perfil | null>(`perfil:${usuario}:dados`, null);
  const [filmes, setFilmes] = useEstadoAba<Filme[]>(`perfil:${usuario}:filmes`, []);
  const [carregou, setCarregou] = useEstadoAba(`perfil:${usuario}:carregou`, false);
  const [carregando, setCarregando] = useState(!carregou);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [abaAtiva, setAbaAtiva] = useEstadoAba<AbaPerfil>(`perfil:${usuario}:aba`, "avaliar");

  useEffect(() => {
    let ativo = true;

    // Ao voltar para a aba, as preferências em edição permanecem intactas;
    // somente a lista de avaliações é atualizada em segundo plano.
    if (carregou) {
      api.listarFilmes("assistido")
        .then(({ filmes }) => { if (ativo) setFilmes(filmes); })
        .catch(() => {});
      return () => { ativo = false; };
    }

    setCarregando(true);
    Promise.all([api.buscarPerfil(usuario), api.listarFilmes("assistido")])
      .then(([{ perfil }, { filmes }]) => {
        if (!ativo) return;
        setPerfil(perfil);
        setFilmes(filmes);
        setCarregou(true);
        setErro(null);
      })
      .catch((e) => {
        if (ativo) setErro(e instanceof Error ? e.message : "Erro ao carregar perfil.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => { ativo = false; };
  }, [usuario]);

  async function recarregarFilmes() {
    try {
      const { filmes } = await api.listarFilmes("assistido");
      setFilmes(filmes);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao atualizar as avaliações.");
    }
  }

  async function salvar() {
    if (!perfil) return;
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

  const quantidadePendentes = filmes.filter((filme) =>
    usuario === "brunno" ? filme.nota_brunno === null : filme.nota_paloma === null
  ).length;

  return (
    <>
      <section className="mb-7 mt-3 sm:mb-10 sm:mt-6">
        <p className="eyebrow mb-3 text-[var(--accent-2)]">Seu gosto, suas regras</p>
        <h1 className="page-title">Meu perfil</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">Acompanhe o que ainda falta avaliar e ajuste as preferências que orientam a curadoria para vocês dois.</p>
      </section>

      <div className="mb-8 grid w-full max-w-2xl grid-cols-3 rounded-[20px] border border-border bg-surface-alt p-1" role="tablist" aria-label="Seções do perfil">
        <button
          type="button"
          role="tab"
          id="aba-avaliar"
          aria-controls="painel-avaliar"
          aria-selected={abaAtiva === "avaliar"}
          onClick={() => setAbaAtiva("avaliar")}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-[16px] px-2 text-[11px] font-semibold sm:gap-2 sm:px-4 sm:text-sm"
          style={{ background: abaAtiva === "avaliar" ? "var(--ink)" : "transparent", color: abaAtiva === "avaliar" ? "var(--surface)" : "var(--muted)" }}
        >
          <Star size={14} /> <span className="sm:hidden">Avaliar</span><span className="hidden sm:inline">Para avaliar</span>
          {quantidadePendentes > 0 && <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[9px] text-white">{quantidadePendentes}</span>}
        </button>
        <button
          type="button"
          role="tab"
          id="aba-preferencias"
          aria-controls="painel-preferencias"
          aria-selected={abaAtiva === "perfil"}
          onClick={() => setAbaAtiva("perfil")}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-[16px] px-2 text-[11px] font-semibold sm:gap-2 sm:px-4 sm:text-sm"
          style={{ background: abaAtiva === "perfil" ? "var(--ink)" : "transparent", color: abaAtiva === "perfil" ? "var(--surface)" : "var(--muted)" }}
        ><UserRound size={14} /> Preferências</button>
        <button
          type="button"
          role="tab"
          id="aba-criterios"
          aria-controls="painel-criterios"
          aria-selected={abaAtiva === "configuracoes"}
          onClick={() => setAbaAtiva("configuracoes")}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-[16px] px-2 text-[11px] font-semibold sm:gap-2 sm:px-4 sm:text-sm"
          style={{ background: abaAtiva === "configuracoes" ? "var(--ink)" : "transparent", color: abaAtiva === "configuracoes" ? "var(--surface)" : "var(--muted)" }}
        ><Settings2 size={14} /> Critérios</button>
      </div>

      {erro && <p role="alert" className="mb-5 text-sm text-red-500">{erro}</p>}
      {carregando ? (
        <div className="flex min-h-48 items-center justify-center"><span className="loading-ring" aria-label="Carregando" /></div>
      ) : abaAtiva === "avaliar" ? (
        <div id="painel-avaliar" role="tabpanel" aria-labelledby="aba-avaliar">
          <AvaliacoesPendentes filmes={filmes} usuario={usuario} onAtualizado={recarregarFilmes} />
        </div>
      ) : !perfil ? null : abaAtiva === "perfil" ? (
        <div id="painel-preferencias" role="tabpanel" aria-labelledby="aba-preferencias" className="max-w-3xl">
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
        <div id="painel-criterios" role="tabpanel" aria-labelledby="aba-criterios" className="max-w-3xl">
          <ConfiguracaoPerfil perfil={perfil} onAtualizado={() => {
            api.buscarPerfil(usuario).then(({ perfil }) => setPerfil(perfil)).catch(() => {});
          }} />
        </div>
      )}
    </>
  );
}
