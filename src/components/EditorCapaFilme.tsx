"use client";

import { useRef, useState } from "react";
import { Film, ImagePlus, Sparkles, Trash2, Upload } from "lucide-react";

function redimensionarCapa(file: File, tamanhoMaximo = 1000): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    leitor.onload = () => {
      const imagem = new Image();
      imagem.onerror = () => reject(new Error("Arquivo de imagem inválido."));
      imagem.onload = () => {
        const escala = Math.min(1, tamanhoMaximo / Math.max(imagem.width, imagem.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(imagem.width * escala);
        canvas.height = Math.round(imagem.height * escala);
        const contexto = canvas.getContext("2d");
        if (!contexto) {
          reject(new Error("Não foi possível processar a imagem."));
          return;
        }
        contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      imagem.src = leitor.result as string;
    };
    leitor.readAsDataURL(file);
  });
}

export default function EditorCapaFilme({
  titulo,
  ano,
  categoria,
  genero,
  plataforma,
  sinopse,
  fase,
  valor,
  onChange,
}: {
  titulo: string;
  ano?: number | null;
  categoria?: string | null;
  genero?: string | null;
  plataforma?: string | null;
  sinopse?: string | null;
  fase?: string | null;
  valor: string;
  onChange: (url: string) => void;
}) {
  const inputArquivo = useRef<HTMLInputElement>(null);
  const [buscando, setBuscando] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const imagemLocal = valor.startsWith("data:image/");

  async function buscarCapa() {
    if (!titulo.trim()) {
      setErro("Informe o título antes de buscar a capa.");
      return;
    }

    setBuscando(true);
    setErro(null);
    try {
      const res = await fetch("/api/filmes/preencher-dados", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titulo: titulo.trim(),
          ano,
          categoria,
          genero,
          plataforma,
          sinopse,
          fase,
          apenasCapa: true,
        }),
      });
      const { dados, error } = await res.json();
      if (!res.ok || error) throw new Error(error || "Erro ao buscar a capa.");
      if (!dados?.banner_url) {
        throw new Error("Não encontrei uma capa para este título. Você pode colar uma URL ou enviar uma imagem.");
      }
      onChange(dados.banner_url);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao buscar a capa.");
    } finally {
      setBuscando(false);
    }
  }

  async function enviarCapa(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErro("Escolha um arquivo de imagem.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setErro("Escolha uma imagem de até 12 MB.");
      return;
    }

    setProcessando(true);
    setErro(null);
    try {
      onChange(await redimensionarCapa(file));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao processar a imagem.");
    } finally {
      setProcessando(false);
      if (inputArquivo.current) inputArquivo.current.value = "";
    }
  }

  return (
    <section className="mb-6 border-y border-border py-5" aria-labelledby="titulo-editor-capa">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="movie-poster-wrap w-24 shrink-0 self-start sm:w-28">
          {valor ? (
            // Capas externas ou imagens locais convertidas para data URL.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={valor} alt={`Prévia da capa de ${titulo}`} className="movie-poster" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--accent-soft)] p-3 text-center text-[var(--accent-2)]">
              <Film size={24} strokeWidth={1.4} aria-hidden="true" />
              <span className="text-[11px] font-medium">Sem capa</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p id="titulo-editor-capa" className="font-display text-sm font-semibold text-ink">Capa do título</p>
          <p className="mt-1 text-xs leading-5 text-muted">A busca cruza os dados do título para distinguir remakes e obras homônimas. Você também pode colar uma URL ou enviar uma imagem.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={buscarCapa}
              disabled={buscando || processando || !titulo.trim()}
              className="btn-secondary min-h-11 px-3 text-xs disabled:opacity-50"
            >
              <Sparkles size={14} /> {buscando ? "Identificando a obra..." : "Buscar com estes dados"}
            </button>
            <button
              type="button"
              onClick={() => inputArquivo.current?.click()}
              disabled={processando || buscando}
              className="btn-secondary min-h-11 px-3 text-xs disabled:opacity-50"
            >
              {imagemLocal ? <ImagePlus size={14} /> : <Upload size={14} />}
              {processando ? "Processando..." : imagemLocal ? "Trocar imagem" : "Enviar imagem"}
            </button>
            {valor && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setErro(null);
                }}
                className="btn-secondary min-h-11 px-3 text-xs text-muted"
              >
                <Trash2 size={14} /> Remover
              </button>
            )}
          </div>
        </div>
      </div>

      <label className="mt-4 flex flex-col gap-1.5 text-xs font-medium text-muted">
        URL da capa {imagemLocal && <span className="font-normal">(substitui a imagem enviada)</span>}
        <input
          type="url"
          inputMode="url"
          value={imagemLocal ? "" : valor}
          onChange={(event) => {
            onChange(event.target.value);
            setErro(null);
          }}
          className="px-3 text-sm text-ink"
          placeholder="https://..."
        />
      </label>
      <input
        ref={inputArquivo}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => enviarCapa(event.target.files?.[0])}
      />
      {erro && <p role="alert" className="mt-3 text-xs leading-5 text-red-500">{erro}</p>}
    </section>
  );
}
