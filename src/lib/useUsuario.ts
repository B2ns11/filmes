"use client";

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { useRouter } from "next/navigation";
import type { Usuario } from "./types";

const CHAVE = "nosso-cinema:usuario";
const estadosAbas = new Map<string, unknown>();
let usuarioMemoria: Usuario | null = null;
let usuarioLido = false;

// Mantém o estado das abas durante a navegação interna, sem reter dados depois
// que o usuário sai do perfil. A atualização continua em segundo plano.
export function useEstadoAba<T>(
  chave: string,
  valorInicial: T
): [T, Dispatch<SetStateAction<T>>] {
  const [valor, setValor] = useState<T>(() =>
    estadosAbas.has(chave) ? (estadosAbas.get(chave) as T) : valorInicial
  );

  useEffect(() => {
    estadosAbas.set(chave, valor);
  }, [chave, valor]);

  return [valor, setValor];
}

export function useUsuario() {
  const [usuario, setUsuarioState] = useState<Usuario | null>(usuarioMemoria);
  const [carregado, setCarregado] = useState(usuarioLido);
  const router = useRouter();

  useEffect(() => {
    if (usuarioLido) return;
    const salvo = window.localStorage.getItem(CHAVE);
    if (salvo === "brunno" || salvo === "paloma") {
      usuarioMemoria = salvo;
      setUsuarioState(salvo);
    }
    usuarioLido = true;
    setCarregado(true);
  }, []);

  const entrar = useCallback((u: Usuario) => {
    window.localStorage.setItem(CHAVE, u);
    usuarioMemoria = u;
    usuarioLido = true;
    setUsuarioState(u);
    setCarregado(true);
  }, []);

  const sair = useCallback(() => {
    window.localStorage.removeItem(CHAVE);
    estadosAbas.clear();
    usuarioMemoria = null;
    usuarioLido = true;
    setUsuarioState(null);
    setCarregado(true);
    router.push("/");
  }, [router]);

  return { usuario, carregado, entrar, sair };
}
