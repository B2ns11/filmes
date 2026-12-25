import { ImageResponse } from "next/og";

export function gerarIconeApp(tamanho: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#080808"/><g transform="translate(76 76) scale(7.5)" fill="#f5f5f3"><path d="M6 27V13a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v14H6Z"/><path d="M26 27V13a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v14H26Z"/><path d="M4 25h40a4 4 0 0 1 4 4v5a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8v-5a4 4 0 0 1 4-4Z"/><circle cx="24" cy="15" r="2.5" fill="#e49a64"/></g></svg>`;
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex" }}>
        <img src={src} width={tamanho} height={tamanho} alt="" />
      </div>
    ),
    { width: tamanho, height: tamanho }
  );
}
