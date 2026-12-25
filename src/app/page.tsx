"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import LogoNossoCinema from "@/components/LogoNossoCinema";
import { useUsuario } from "@/lib/useUsuario";
import type { Usuario } from "@/lib/types";

const CARTOES: { usuario: Usuario; nome: string; descricao: string }[] = [
  { usuario: "brunno", nome: "Brunno", descricao: "Sessão em modo escuro" },
  { usuario: "paloma", nome: "Paloma", descricao: "Sessão em modo claro" },
];

export default function SelecionarUsuarioPage() {
  const { entrar } = useUsuario();
  const router = useRouter();
  const [fotos, setFotos] = useState<Record<string, string | null>>({});

  useEffect(() => {
    delete document.documentElement.dataset.user;
    document.documentElement.style.backgroundColor = "#080808";
    document.body.style.backgroundColor = "#080808";
    window.scrollTo(0, 0);

    return () => {
      document.body.style.removeProperty("background-color");
    };
  }, []);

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

  return (
    <>
      <meta name="theme-color" content="#080808" />
      <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#080808] px-5 pb-6 pt-[max(env(safe-area-inset-top),0.75rem)] text-white sm:px-10 sm:pb-8 sm:pt-8">
        <div className="pointer-events-none absolute -right-32 -top-32 h-[480px] w-[480px] rounded-full bg-[#b95d13]/15 blur-[120px]" />
        <header className="relative mx-auto flex w-full max-w-6xl items-center">
          <LogoNossoCinema simboloClassName="h-9 w-9" acento="#e49a64" />
        </header>

        <section className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center py-6 sm:py-10">
          <p className="eyebrow mb-3 text-[#e49a64]">Uma sessão, dois gostos</p>
          <h1 className="max-w-3xl text-[clamp(2.35rem,10vw,6.8rem)] font-semibold leading-[0.95] tracking-[-0.055em] sm:text-[clamp(2.8rem,7vw,6.8rem)]">
            O próximo filme<br /><span className="text-white/35">começa com você.</span>
          </h1>
          <p className="mt-4 text-sm text-white/55 sm:mt-6 sm:text-base">Quem está assistindo agora?</p>

          <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2">
            {CARTOES.map((cartao) => (
              <button
                key={cartao.usuario}
                onClick={() => {
                  entrar(cartao.usuario);
                  router.replace("/assistidos");
                }}
                className={`group flex min-h-[112px] items-center gap-4 rounded-[24px] border p-4 text-left transition-all duration-300 hover:-translate-y-1 sm:min-h-[128px] sm:p-5 ${
                  cartao.usuario === "brunno"
                    ? "border-white/15 bg-white/[0.055] hover:bg-white/[0.09]"
                    : "border-white/50 bg-[#f2f4f5] text-[#171719] hover:bg-white"
                }`}
              >
                <span className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[20px] font-display text-2xl font-semibold sm:h-20 sm:w-20 ${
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
    </>
  );
}
