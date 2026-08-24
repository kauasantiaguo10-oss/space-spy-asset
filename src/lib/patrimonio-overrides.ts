import { useEffect, useState } from "react";
import { postos as postosBase, type Posto } from "@/data/patrimonio";

export type Override = {
  nome?: string;
  nomeTarde?: string;
  removido?: boolean;
};

export type Overrides = Record<string, Override>;

const KEY = "patrimonio-overrides-v1";

export function readOverrides(): Overrides {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Overrides) : {};
  } catch {
    return {};
  }
}

export function writeOverrides(o: Overrides) {
  window.localStorage.setItem(KEY, JSON.stringify(o));
  window.dispatchEvent(new Event("patrimonio-overrides"));
}

export function applyOverrides(overrides: Overrides): Posto[] {
  return postosBase
    .filter((p) => !overrides[p.numero]?.removido)
    .map((p) => {
      const o = overrides[p.numero];
      if (!o) return p;
      const nome = o.nome?.trim() ? o.nome.trim() : p.nome;
      const nomeTarde = o.nomeTarde !== undefined ? o.nomeTarde.trim() : p.nomeTarde;
      const next: Posto = { ...p, nome };
      if (nomeTarde) next.nomeTarde = nomeTarde;
      else delete next.nomeTarde;
      if (p.vaga && nome !== p.nome) delete next.vaga;
      return next;
    });
}

/** Postos com os ajustes feitos na tela de administrador aplicados. */
export function usePostos() {
  const [overrides, setOverrides] = useState<Overrides>({});

  useEffect(() => {
    const sync = () => setOverrides(readOverrides());
    sync();
    window.addEventListener("patrimonio-overrides", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("patrimonio-overrides", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return { postos: applyOverrides(overrides), overrides, setOverrides };
}
