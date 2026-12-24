"use client";

import { useRef, useState } from "react";
import { Camera, Trash2, UserRound } from "lucide-react";

function redimensionar(file: File, tamanho = 400): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não deu pra ler a imagem."));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Arquivo de imagem inválido."));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const escala = Math.min(1, tamanho / Math.max(img.width, img.height));
        canvas.width = img.width * escala;
        canvas.height = img.height * escala;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas indisponível."));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = leitor.result as string;
    };
    leitor.readAsDataURL(file);
  });
}

export default function PhotoUpload({ valor, onChange }: { valor: string | null; onChange: (base64: string | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function lidarComArquivo(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErro("Escolha um arquivo de imagem.");
      return;
    }
    setErro(null);
    setCarregando(true);
    try {
      onChange(await redimensionar(file));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao processar a imagem.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[28px] bg-[var(--accent-soft)] text-[var(--accent-2)] shadow-sm sm:h-28 sm:w-28">
        {valor ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={valor} alt="Foto de perfil" className="h-full w-full object-cover" />
        ) : <UserRound size={34} strokeWidth={1.3} />}
      </div>
      <div className="flex min-w-0 flex-col items-start gap-2">
        <p className="text-sm font-semibold">Sua foto</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => inputRef.current?.click()} className="btn-secondary min-h-9 px-3 py-2 text-xs" disabled={carregando}>
            <Camera size={14} />{carregando ? "Carregando..." : "Trocar foto"}
          </button>
          {valor && <button type="button" onClick={() => onChange(null)} className="btn-secondary min-h-9 px-3 py-2 text-xs text-muted" aria-label="Remover foto"><Trash2 size={14} /></button>}
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => lidarComArquivo(e.target.files?.[0])} />
      {erro && <p className="text-xs text-red-500">{erro}</p>}
    </div>
  );
}
