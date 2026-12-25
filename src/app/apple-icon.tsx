import { gerarIconeApp } from "@/lib/icone-app";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return gerarIconeApp(size.width);
}
