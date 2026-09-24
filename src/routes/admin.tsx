import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import {
  divisoes,
  nomeDoPosto,
  postos as postosBase,
  turnos,
  type Divisao,
  type Item,
  type Turno,
} from "@/data/patrimonio";
import {
  readOverrides,
  readExtras,
  writeOverrides,
  writeExtras,
  applyOverrides,
  proximoNumero,
  fetchEstado,
  type Overrides,
  type PostoExtra,
} from "@/lib/patrimonio-overrides";
import { getAdminStatus, unlockAdmin, lockAdmin, salvarEstado } from "@/lib/admin.functions";
import plantaAsset from "@/assets/planta.png.asset.json";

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

const TIPOS = ["Mesa", "Teclado", "Gaveta", "Armário", "Computador (ETR)", "Outro"] as const;

const itensVazios = (): Item[] => [
  { tipo: "Mesa", numero: "" },
  { tipo: "Teclado", numero: "" },
  { tipo: "Gaveta", numero: "" },
  { tipo: "Computador (ETR)", numero: "" },
];

function Painel({ onSair }: { onSair: () => void }) {
  const [overrides, setOverrides] = useState<Overrides>({});
  const [extras, setExtras] = useState<PostoExtra[]>([]);
  const [turno, setTurno] = useState<Turno>("manha");
  const [a, setA] = useState("");
  const [b, setB] = useState("");

  // formulário de novo posto
  const [novoNome, setNovoNome] = useState("");
  const [novoNomeTarde, setNovoNomeTarde] = useState("");
  const [novaDivisao, setNovaDivisao] = useState<Divisao>("CGAUX");
  const [novoX, setNovoX] = useState("50");
  const [novoY, setNovoY] = useState("50");
  const [novosItens, setNovosItens] = useState<Item[]>(itensVazios());

  // edição de itens de um posto existente
  const [postoItens, setPostoItens] = useState("");

  const publicar = useServerFn(salvarEstado);
  const [pendente, setPendente] = useState(false);
  const [statusPub, setStatusPub] = useState<"" | "salvando" | "ok" | "erro">("");

  useEffect(() => {
    const temRascunho = window.localStorage.getItem("patrimonio-rascunho-v1") === "1";
    if (temRascunho) {
      setOverrides(readOverrides());
      setExtras(readExtras());
      setPendente(true);
    } else {
      fetchEstado().then((e) => {
        if (!e) return;
        setOverrides(e.overrides);
        setExtras(e.extras);
      });
    }
  }, []);

  const marcarPendente = () => {
    window.localStorage.setItem("patrimonio-rascunho-v1", "1");
    setPendente(true);
    setStatusPub("");
  };

  const salvar = (next: Overrides) => {
    setOverrides(next);
    writeOverrides(next);
    marcarPendente();
  };

  const salvarExtras = (next: PostoExtra[]) => {
    setExtras(next);
    writeExtras(next);
    marcarPendente();
  };

  const salvarNoSite = async () => {
    setStatusPub("salvando");
    const r = await publicar({ data: { overrides, extras } });
    if (r.ok) {
      window.localStorage.removeItem("patrimonio-rascunho-v1");
      setPendente(false);
      setStatusPub("ok");
    } else setStatusPub("erro");
  };

  const visiveis = applyOverrides(overrides, extras);
  const todos = [...postosBase, ...extras].sort((x, y) => x.numero - y.numero);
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

  const adicionarPosto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome.trim()) return;
    const numero = proximoNumero(extras);
    const novo: PostoExtra = {
      numero,
      nome: novoNome.trim(),
      divisao: novaDivisao,
      itens: novosItens.filter((i) => i.numero.trim()).map((i) => ({ ...i, numero: i.numero.trim() })),
      x: Math.min(100, Math.max(0, Number(novoX) || 50)),
      y: Math.min(100, Math.max(0, Number(novoY) || 50)),
    };
    if (novoNomeTarde.trim()) novo.nomeTarde = novoNomeTarde.trim();
    salvarExtras([...extras, novo]);
    setNovoNome("");
    setNovoNomeTarde("");
    setNovosItens(itensVazios());
  };

  const excluirExtra = (numero: number) => {
    salvarExtras(extras.filter((e) => e.numero !== numero));
    const { [numero]: _drop, ...resto } = overrides;
    salvar(resto);
  };

  // itens do posto selecionado
  const numeroSel = Number(postoItens);
  const postoSel = visiveis.find((p) => p.numero === numeroSel);
  const itensSel = postoSel?.itens ?? [];

  const salvarItens = (itens: Item[]) =>
    salvar({ ...overrides, [numeroSel]: { ...overrides[numeroSel], itens } });

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="font-display text-lg font-semibold text-foreground">
              Administração dos postos
            </h1>
            <p className="text-sm text-muted-foreground">
              Adicione postos, cadastre itens, troque pessoas de lugar ou remova postos da planta.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-muted-foreground">
              {statusPub === "salvando"
                ? "Salvando…"
                : statusPub === "ok"
                  ? "Salvo no site para todos ✓"
                  : statusPub === "erro"
                    ? "Erro ao salvar — tente de novo"
                    : pendente
                      ? "Alterações não salvas"
                      : "Tudo salvo"}
            </span>
            <button
              type="button"
              onClick={salvarNoSite}
              disabled={statusPub === "salvando"}
              className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              Salvar no site
            </button>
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

        {/* Novo posto */}
        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-display text-base font-semibold text-foreground">
            Adicionar novo posto
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Cadastre a pessoa (ou mesa nova) e os números de patrimônio dos itens dela. O posto
            recebe o número {proximoNumero(extras)} e aparece na planta na posição indicada.
          </p>
          <form onSubmit={adicionarPosto} className="mt-4 space-y-4">
            <div className="flex flex-wrap gap-3">
              <label className="text-sm text-muted-foreground">
                Nome (manhã)
                <input
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  placeholder="Ex.: Maria Souza"
                  className="mt-1 block w-56 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
              <label className="text-sm text-muted-foreground">
                Nome (tarde) — opcional
                <input
                  value={novoNomeTarde}
                  onChange={(e) => setNovoNomeTarde(e.target.value)}
                  placeholder="Quem ocupa à tarde"
                  className="mt-1 block w-56 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
              <label className="text-sm text-muted-foreground">
                Divisão
                <select
                  value={novaDivisao}
                  onChange={(e) => setNovaDivisao(e.target.value as Divisao)}
                  className="mt-1 block w-40 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {divisoes.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <p className="text-sm font-semibold text-foreground">
                Clique na planta onde o posto {proximoNumero(extras)} vai ficar
              </p>
              <div
                className="relative mt-2 w-full cursor-crosshair overflow-hidden rounded border border-border"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setNovoX(String(((e.clientX - r.left) / r.width) * 100));
                  setNovoY(String(((e.clientY - r.top) / r.height) * 100));
                }}
              >
                <img src={plantaAsset.url} alt="Planta para posicionar o novo posto" className="w-full select-none" draggable={false} />
                {visiveis.map((p) => (
                  <span
                    key={p.numero}
                    className="pointer-events-none absolute flex size-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-muted-foreground text-[0.5rem] font-bold text-background opacity-70"
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  >
                    {p.numero}
                  </span>
                ))}
                <span
                  className="pointer-events-none absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-card bg-primary text-[0.6rem] font-bold text-primary-foreground marker-pulse"
                  style={{ left: `${novoX}%`, top: `${novoY}%` }}
                >
                  {proximoNumero(extras)}
                </span>
              </div>
            </div>

            <EditorItens
              itens={novosItens}
              onChange={setNovosItens}
              titulo="Itens do novo posto"
            />

            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Adicionar posto
            </button>
          </form>

          {extras.length > 0 && (
            <ul className="mt-5 divide-y divide-border border-t border-border">
              {extras.map((e) => (
                <li key={e.numero} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span className="w-8 font-mono font-semibold text-muted-foreground">
                    {e.numero}
                  </span>
                  <span className="flex-1 text-foreground">
                    {e.nome}
                    {e.nomeTarde ? ` / ${e.nomeTarde} (tarde)` : ""}
                  </span>
                  <span className="text-xs text-muted-foreground">{e.divisao}</span>
                  <span className="text-xs text-muted-foreground">{e.itens.length} itens</span>
                  <button
                    type="button"
                    onClick={() => excluirExtra(e.numero)}
                    className="rounded-md bg-destructive px-3 py-1.5 text-sm font-medium text-destructive-foreground hover:opacity-90"
                  >
                    Excluir
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Itens de um posto existente */}
        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-display text-base font-semibold text-foreground">
            Cadastrar / editar itens de um posto
          </h2>
          <label className="mt-3 block text-sm text-muted-foreground">
            Posto
            <select
              value={postoItens}
              onChange={(e) => setPostoItens(e.target.value)}
              className="mt-1 block w-72 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="">Selecione…</option>
              {visiveis.map((p) => (
                <option key={p.numero} value={p.numero}>
                  {p.numero}. {nomeDoPosto(p, turno)}
                </option>
              ))}
            </select>
          </label>

          {postoSel && (
            <div className="mt-4 space-y-3">
              <EditorItens itens={itensSel} onChange={salvarItens} titulo="Itens cadastrados" />
              {overrides[numeroSel]?.itens && (
                <button
                  type="button"
                  onClick={() => {
                    const { itens: _drop, ...resto } = overrides[numeroSel]!;
                    salvar({ ...overrides, [numeroSel]: resto });
                  }}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Restaurar itens originais deste posto
                </button>
              )}
            </div>
          )}
        </section>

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
            {todos.map((p) => {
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

function EditorItens({
  itens,
  onChange,
  titulo,
}: {
  itens: Item[];
  onChange: (itens: Item[]) => void;
  titulo: string;
}) {
  const atualizar = (i: number, patch: Partial<Item>) =>
    onChange(itens.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  return (
    <div className="rounded-md border border-border bg-secondary/40 p-3">
      <p className="text-sm font-semibold text-foreground">{titulo}</p>
      <ul className="mt-2 space-y-2">
        {itens.map((it, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2">
            <select
              value={TIPOS.includes(it.tipo as (typeof TIPOS)[number]) ? it.tipo : "Outro"}
              onChange={(e) => atualizar(i, { tipo: e.target.value })}
              className="rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground"
            >
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            {!TIPOS.includes(it.tipo as (typeof TIPOS)[number]) && (
              <input
                value={it.tipo}
                onChange={(e) => atualizar(i, { tipo: e.target.value })}
                placeholder="Tipo do item"
                className="w-40 rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground"
              />
            )}
            <input
              value={it.numero}
              onChange={(e) => atualizar(i, { numero: e.target.value })}
              placeholder="Número de patrimônio"
              className="w-52 rounded-md border border-input bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            />
            <button
              type="button"
              onClick={() => onChange(itens.filter((_, idx) => idx !== i))}
              className="rounded-md border border-input px-2 py-1.5 text-sm text-foreground hover:bg-secondary"
            >
              Remover
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onChange([...itens, { tipo: "Mesa", numero: "" }])}
        className="mt-2 text-sm font-medium text-primary hover:underline"
      >
        + Adicionar item
      </button>
    </div>
  );
}
