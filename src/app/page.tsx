"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clapperboard } from "lucide-react";
import { useUsuario } from "@/lib/useUsuario";
import type { Usuario } from "@/lib/types";

const CARTOES: { usuario: Usuario; nome: string; descricao: string }[] = [
  { usuario: "brunno", nome: "Brunno", descricao: "Sessão em modo escuro" },
  { usuario: "paloma", nome: "Paloma", descricao: "Sessão em modo claro" },
];

export default function SelecionarUsuarioPage() {
  const { usuario, carregado, entrar } = useUsuario();
  const router = useRouter();
  const [fotos, setFotos] = useState<Record<string, string | null>>({});

  useEffect(() => { delete document.documentElement.dataset.user; }, []);
  useEffect(() => {
    if (carregado && usuario) router.replace("/assistidos");
  }, [carregado, usuario, router]);
  useEffect(() => {
    fetch("/api/perfil")
      .then((r) => r.json())
      .then((data) => {
        const mapa: Record<string, string | null> = {};
        for (const p of data.perfis || []) mapa[p.usuario] = p.foto_base64 || null;
        setFotos(mapa);
      })
      .catch(() => {});
  }, []);

  if (!carregado || usuario) return null;

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#080808] px-5 py-8 text-white sm:px-10 sm:py-10">
      <div className="pointer-events-none absolute -right-32 -top-32 h-[480px] w-[480px] rounded-full bg-[#b95d13]/15 blur-[120px]" />
      <header className="relative mx-auto flex w-full max-w-6xl items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20"><Clapperboard size={18} /></span>
        <span className="font-display text-sm font-semibold">Nosso Cinema</span>
      </header>

      <section className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center py-12">
        <p className="eyebrow mb-4 text-[#e49a64]">Uma sessão, dois gostos</p>
        <h1 className="max-w-3xl text-[clamp(2.8rem,7vw,6.8rem)] font-semibold leading-[0.95] tracking-[-0.055em]">
          O próximo filme<br /><span className="text-white/35">começa com você.</span>
        </h1>
        <p className="mt-6 text-sm text-white/55 sm:text-base">Quem está assistindo agora?</p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {CARTOES.map((cartao) => (
            <button
              key={cartao.usuario}
              onClick={() => entrar(cartao.usuario)}
              className={`group flex min-h-[150px] items-center gap-5 rounded-[26px] border p-5 text-left transition-all duration-300 hover:-translate-y-1 sm:p-6 ${
                cartao.usuario === "brunno"
                  ? "border-white/15 bg-white/[0.055] hover:bg-white/[0.09]"
                  : "border-white/50 bg-[#f2f4f5] text-[#171719] hover:bg-white"
              }`}
            >
              <span className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[22px] font-display text-2xl font-semibold sm:h-24 sm:w-24 ${
                cartao.usuario === "brunno" ? "bg-[#b95d13] text-white" : "bg-[#ffdfe6] text-[#743547]"
              }`}>
                {fotos[cartao.usuario] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotos[cartao.usuario] as string} alt={cartao.nome} className="h-full w-full object-cover" />
                ) : cartao.nome.charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-2xl font-semibold">{cartao.nome}</span>
                <span className={`mt-1 block text-xs ${cartao.usuario === "brunno" ? "text-white/45" : "text-black/45"}`}>{cartao.descricao}</span>
              </span>
              <ArrowRight size={20} className="shrink-0 transition-transform group-hover:translate-x-1" />
            </button>
          ))}
        </div>
      </section>
      <footer className="relative mx-auto w-full max-w-6xl text-[11px] text-white/30">Filmes, séries e memórias de vocês dois.</footer>
    </main>
  );
}
