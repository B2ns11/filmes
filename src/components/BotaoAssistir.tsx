import { ArrowUpRight } from "lucide-react";

interface BotaoAssistirProps {
  linkStreaming?: string;
  tamanho?: "pequeno" | "grande";
}

export default function BotaoAssistir({ linkStreaming, tamanho = "grande" }: BotaoAssistirProps) {
  if (!linkStreaming?.trim()) return null;
  return (
    <a
      href={linkStreaming}
      target="_blank"
      rel="noopener noreferrer"
      className={`${tamanho === "pequeno" ? "btn-secondary min-h-9 px-3 py-2 text-xs" : "btn-primary w-full"}`}
      onClick={(event) => event.stopPropagation()}
    >
      Assistir <ArrowUpRight size={tamanho === "pequeno" ? 13 : 16} />
    </a>
  );
}
