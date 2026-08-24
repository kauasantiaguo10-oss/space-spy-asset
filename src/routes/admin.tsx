import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { nomeDoPosto, postos as postosBase, turnos, type Turno } from "@/data/patrimonio";
import {
  readOverrides,
  writeOverrides,
  applyOverrides,
  type Overrides,
} from "@/lib/patrimonio-overrides";
import { getAdminStatus, unlockAdmin, lockAdmin } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administração · Controle de Patrimônio" },
      {
        name: "description",
        content: "Área restrita para trocar pessoas de lugar ou remover postos da planta.",
      },
      { property: "og:title", content: "Administração · Controle de Patrimônio" },
      {
        property: "og:description",
        content: "Área restrita de gestão dos postos de trabalho.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const status = useServerFn(getAdminStatus);
  const unlock = useServerFn(unlockAdmin);
  const lock = useServerFn(lockAdmin);
  const [unlocked, setUnlocked] = useState<boolean | null>(null);
  const [erro, setErro] = useState(false);
  const [senha, setSenha] = useState("");

  useEffect(() => {
    status().then((r) => setUnlocked(r.unlocked));
  }, [status]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    const { ok } = await unlock({ data: { password: senha } });
    setSenha("");
    if (ok) setUnlocked(true);
    else setErro(true);
  }

  if (unlocked === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Carregando…</p>
      </main>
    );
  }

  if (!unlocked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6">
        <form
          onSubmit={entrar}
          className="w-full max-w-sm rounded-lg border border-border bg-card p-6"
        >
          <h1 className="font-display text-xl font-semibold text-foreground">Área restrita</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Informe a senha do administrador para gerenciar os postos.
          </p>
          <input
            type="password"
            value={senha}
            onChange={(e) => {
              setSenha(e.target.value);
              setErro(false);
            }}
            autoComplete="current-password"
            placeholder="Senha do administrador"
            className="mt-4 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
          {erro && <p className="mt-2 text-sm text-destructive">Senha incorreta.</p>}
          <button
            type="submit"
            className="mt-4 w-full rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Entrar
          </button>
          <Link to="/" className="mt-4 block text-center text-sm text-primary hover:underline">
            ← Início
          </Link>
        </form>
      </main>
    );
  }

  return <Painel onSair={async () => (await lock(), setUnlocked(false))} />;
}

function Painel({ onSair }: { onSair: () => void }) {
  const [overrides, setOverrides] = useState<Overrides>({});
  const [turno, setTurno] = useState<Turno>("manha");
  const [a, setA] = useState("");
  const [b, setB] = useState("");

  useEffect(() => setOverrides(readOverrides()), []);

  const salvar = (next: Overrides) => {
    setOverrides(next);
    writeOverrides(next);
  };

  const visiveis = applyOverrides(overrides);
  const campo = turno === "manha" ? "nome" : "nomeTarde";

  const nomeAtual = (numero: number) => {
    const p = visiveis.find((x) => x.numero === numero);
    return p ? nomeDoPosto(p, turno) : "";
  };

  const setNome = (numero: number, valor: string) =>
    salvar({ ...overrides, [numero]: { ...overrides[numero], [campo]: valor } });

  const trocar = () => {
    const na = Number(a);
    const nb = Number(b);
    if (!na || !nb || na === nb) return;
    const va = nomeAtual(na);
    const vb = nomeAtual(nb);
    salvar({
      ...overrides,
      [na]: { ...overrides[na], [campo]: vb },
      [nb]: { ...overrides[nb], [campo]: va },
    });
  };

  const alternarRemocao = (numero: number, removido: boolean) =>
    salvar({ ...overrides, [numero]: { ...overrides[numero], removido } });

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="font-display text-lg font-semibold text-foreground">
              Administração dos postos
            </h1>
            <p className="text-sm text-muted-foreground">
              Troque pessoas de lugar, renomeie ou remova postos da planta.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/planta" className="text-sm font-medium text-primary hover:underline">
              Ver planta
            </Link>
            <button
              type="button"
              onClick={onSair}
              className="rounded-md border border-input px-3 py-1.5 text-sm font-medium text-foreground hover:bg-secondary"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4">
          <span className="text-sm font-semibold text-foreground">Turno editado:</span>
          <div className="inline-flex rounded-full border border-border bg-secondary p-1">
            {turnos.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTurno(t.id)}
                aria-pressed={turno === t.id}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  turno === t.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-display text-base font-semibold text-foreground">
            Trocar duas pessoas de lugar
          </h2>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            {[
              { valor: a, set: setA, label: "Posto A" },
              { valor: b, set: setB, label: "Posto B" },
            ].map((s) => (
              <label key={s.label} className="text-sm text-muted-foreground">
                {s.label}
                <select
                  value={s.valor}
                  onChange={(e) => s.set(e.target.value)}
                  className="mt-1 block w-56 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  <option value="">Selecione…</option>
                  {visiveis.map((p) => (
                    <option key={p.numero} value={p.numero}>
                      {p.numero}. {nomeDoPosto(p, turno)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <button
              type="button"
              onClick={trocar}
              className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90"
            >
              Trocar
            </button>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-display text-base font-semibold text-foreground">Postos</h2>
          <ul className="mt-3 divide-y divide-border">
            {postosBase.map((p) => {
              const removido = overrides[p.numero]?.removido === true;
              return (
                <li key={p.numero} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="w-8 font-mono text-sm font-semibold text-muted-foreground">
                    {p.numero}
                  </span>
                  <input
                    value={removido ? "" : nomeAtual(p.numero)}
                    onChange={(e) => setNome(p.numero, e.target.value)}
                    disabled={removido}
                    placeholder={turno === "tarde" ? "Sem troca no turno da tarde" : "Nome"}
                    className="min-w-52 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground disabled:opacity-50"
                  />
                  <span className="text-xs text-muted-foreground">{p.divisao}</span>
                  <button
                    type="button"
                    onClick={() => alternarRemocao(p.numero, !removido)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                      removido
                        ? "border border-input text-foreground hover:bg-secondary"
                        : "bg-destructive text-destructive-foreground hover:opacity-90"
                    }`}
                  >
                    {removido ? "Restaurar" : "Remover"}
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => salvar({})}
            className="mt-4 text-sm font-medium text-primary hover:underline"
          >
            Restaurar tudo ao original
          </button>
        </section>
      </div>
    </main>
  );
}
