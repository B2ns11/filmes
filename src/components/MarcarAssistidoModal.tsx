"use client";

import { useEffect, useState } from "react";
import { Check, Star } from "lucide-react";
import Modal from "./Modal";
import type { Filme } from "@/lib/types";
import { api } from "@/lib/api";

interface MarcarAssistidoModalProps {
  filme: Filme | null;
  aberto: boolean;
  onFechar: () => void;
  onSalvar: () => void;
  onAssistido?: () => void;
}

export default function MarcarAssistidoModal({
  filme,
  aberto,
  onFechar,
  onSalvar,
  onAssistido,
}: MarcarAssistidoModalProps) {
  const [notaBrunno, setNotaBrunno] = useState("");
  const [notaPaloma, setNotaPaloma] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (filme && aberto) {
      setNotaBrunno(filme.nota_brunno?.toString() || "");
      setNotaPaloma(filme.nota_paloma?.toString() || "");
      setErro(null);
    }
  }, [filme, aberto]);

  if (!filme || !aberto) return null;

  async function salvar() {
    if (!filme) return;
    if (!notaBrunno.trim() && !notaPaloma.trim()) {
      setErro("Coloque pelo menos uma nota.");
      return;
    }
    const notas = [notaBrunno, notaPaloma];
    if (notas.some((nota) => {
      if (!nota.trim()) return false;
      const numero = Number(nota);
      return !Number.isFinite(numero) || numero < 0 || numero > 10;
    })) {
      setErro("As notas precisam estar entre 0 e 10.");
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      await api.atualizarFilme(filme.id, {
        status: "assistido",
        nota_brunno: notaBrunno.trim() ? Number(notaBrunno) : null,
        nota_paloma: notaPaloma.trim() ? Number(notaPaloma) : null,
      });
      await onSalvar();
      onAssistido?.();
      onFechar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao marcar como assistido.");
    } finally {
      setSalvando(false);
    }
  }

  const valores = [notaBrunno, notaPaloma].filter((n) => n.trim()).map(Number);
  const mediaAtual = valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null;

  return (
    <Modal aberto={aberto} onClose={onFechar} titulo="Marcar como assistido">
      <div className="mb-5 border-l-2 border-[var(--accent)] pl-4">
        <h3 className="font-display text-lg font-semibold">{filme.titulo}</h3>
        <p className="mt-1 text-sm text-muted">{[filme.ano, filme.plataforma].filter(Boolean).join(" · ") || filme.categoria}</p>
      </div>
      <p className="mb-4 text-sm leading-relaxed text-muted">Como foi a sessão? Registre a nota de pelo menos um de vocês.</p>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-medium text-muted">
          Nota do Brunno
          <input
            type="number"
            min={0}
            max={10}
            step={0.5}
            inputMode="decimal"
            value={notaBrunno}
            onChange={(e) => { setNotaBrunno(e.target.value); setErro(null); }}
            placeholder="0 a 10"
            className="mt-1.5 w-full px-3"
          />
        </label>
        <label className="text-xs font-medium text-muted">
          Nota da Paloma
          <input
            type="number"
            min={0}
            max={10}
            step={0.5}
            inputMode="decimal"
            value={notaPaloma}
            onChange={(e) => { setNotaPaloma(e.target.value); setErro(null); }}
            placeholder="0 a 10"
            className="mt-1.5 w-full px-3"
          />
        </label>
      </div>
      {mediaAtual !== null && (
        <div className="mt-5 flex items-center justify-between border-y border-border py-4">
          <span className="text-sm text-muted">Média da sessão</span>
          <span className="inline-flex items-center gap-1.5 font-display text-xl font-semibold"><Star size={17} fill="currentColor" />{mediaAtual.toFixed(1)}</span>
        </div>
      )}
      {erro && <p role="alert" className="mt-4 text-sm text-red-500">{erro}</p>}
      <div className="mt-6 flex gap-2.5">
        <button onClick={onFechar} className="btn-secondary flex-1">Cancelar</button>
        <button onClick={salvar} disabled={salvando} className="btn-primary flex-1"><Check size={16} />{salvando ? "Salvando..." : "Marcar assistido"}</button>
      </div>
    </Modal>
  );
}
