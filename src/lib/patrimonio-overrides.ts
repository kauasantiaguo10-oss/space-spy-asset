import { useEffect, useState } from "react";
import { postos as postosBase, type Divisao, type Item, type Posto } from "@/data/patrimonio";

export type Override = {
  nome?: string;
  nomeTarde?: string;
  removido?: boolean;
  /** substitui a lista de itens do posto quando definido */
  itens?: Item[];
};

export type Overrides = Record<string, Override>;

/** postos criados pela tela de administrador */
export type PostoExtra = {
  numero: number;
  nome: string;
  nomeTarde?: string;
  divisao: Divisao;
  itens: Item[];
  x: number;
  y: number;
};

const KEY = "patrimonio-overrides-v1";
const KEY_EXTRAS = "patrimonio-extras-v1";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function readOverrides(): Overrides {
  return read<Overrides>(KEY, {});
}

export function readExtras(): PostoExtra[] {
  return read<PostoExtra[]>(KEY_EXTRAS, []);
}

function notify() {
  window.dispatchEvent(new Event("patrimonio-overrides"));
}

export function writeOverrides(o: Overrides) {
  window.localStorage.setItem(KEY, JSON.stringify(o));
  notify();
}

export function writeExtras(e: PostoExtra[]) {
  window.localStorage.setItem(KEY_EXTRAS, JSON.stringify(e));
  notify();
}

/** próximo número livre considerando base + extras */
export function proximoNumero(extras: PostoExtra[]) {
  const nums = [...postosBase.map((p) => p.numero), ...extras.map((e) => e.numero)];
  return Math.max(0, ...nums) + 1;
}

export function applyOverrides(overrides: Overrides, extras: PostoExtra[] = []): Posto[] {
  const base = postosBase
    .filter((p) => !overrides[p.numero]?.removido)
    .map((p) => {
      const o = overrides[p.numero];
      if (!o) return p;
      const nome = o.nome?.trim() ? o.nome.trim() : p.nome;
      const nomeTarde = o.nomeTarde !== undefined ? o.nomeTarde.trim() : p.nomeTarde;
      const next: Posto = { ...p, nome, itens: o.itens ?? p.itens };
      if (nomeTarde) next.nomeTarde = nomeTarde;
      else delete next.nomeTarde;
      if (p.vaga && nome !== p.nome) delete next.vaga;
      return next;
    });

  const novos: Posto[] = extras
    .filter((e) => !overrides[e.numero]?.removido)
    .map((e) => {
      const o = overrides[e.numero];
      const nome = o?.nome?.trim() ? o.nome.trim() : e.nome;
      const nomeTarde = o?.nomeTarde !== undefined ? o.nomeTarde.trim() : e.nomeTarde;
      const next: Posto = {
        numero: e.numero,
        nome,
        divisao: e.divisao,
        itens: o?.itens ?? e.itens,
        x: e.x,
        y: e.y,
      };
      if (nomeTarde) next.nomeTarde = nomeTarde;
      return next;
    });

  return [...base, ...novos].sort((a, b) => a.numero - b.numero);
}

/** Lê o estado publicado no site (válido para todos os acessos). */
export async function fetchEstado(): Promise<{ overrides: Overrides; extras: PostoExtra[] } | null> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data } = await supabase.from("app_state").select("value").eq("key", "patrimonio").maybeSingle();
  if (!data) return null;
  const v = data.value as { overrides?: Overrides; extras?: PostoExtra[] };
  return { overrides: v.overrides ?? {}, extras: v.extras ?? [] };
}

/** Postos publicados pelo administrador, aplicados sobre os dados originais. */
export function usePostos() {
  const [overrides, setOverrides] = useState<Overrides>({});
  const [extras, setExtras] = useState<PostoExtra[]>([]);

  useEffect(() => {
    let vivo = true;
    fetchEstado().then((e) => {
      if (!vivo || !e) return;
      setOverrides(e.overrides);
      setExtras(e.extras);
    });
    return () => {
      vivo = false;
    };
  }, []);

  return {
    postos: applyOverrides(overrides, extras),
    overrides,
    setOverrides,
    extras,
    setExtras,
  };
}
