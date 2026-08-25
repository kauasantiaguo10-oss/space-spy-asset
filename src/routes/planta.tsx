import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import plantaAsset from "@/assets/planta.png.asset.json";
import {
  itensComuns,
  turnos,
  nomeDoPosto,
  type Posto,
  type Divisao,
  type Turno,
} from "@/data/patrimonio";
import { usePostos } from "@/lib/patrimonio-overrides";

export const Route = createFileRoute("/planta")({
  head: () => ({
    meta: [
      { title: "Planta interativa · Patrimônio do bloco" },
      {
        name: "description",
        content:
          "Clique em cada posto da planta do bloco para consultar os números de patrimônio de mesa, teclado, gaveta e armário.",
      },
      { property: "og:title", content: "Planta interativa · Patrimônio do bloco" },
      {
        property: "og:description",
        content: "Mapa de postos de trabalho com os números de patrimônio de cada item.",
      },
    ],
  }),
  component: Planta,
});

const divCor: Record<Divisao, string> = {
  CGAUX: "bg-div-cgaux",
  COTDI: "bg-div-cotdi",
  COPBA: "bg-div-copba",
  DIPBA: "bg-div-dipba",
  COMUM: "bg-div-comum",
};

function Planta() {
  const [selecionado, setSelecionado] = useState<Posto | null>(null);
  const [turno, setTurno] = useState<Turno>("manha");
  const { postos } = usePostos();

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-lg font-semibold text-foreground">Planta do bloco</h1>
            <p className="text-sm text-muted-foreground">
              Toque em um número para ver o patrimônio do posto. Turno da tarde mostra quem ocupa a mesma cadeira.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Turno"
              className="inline-flex rounded-full border border-border bg-secondary p-1"
            >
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
            <Link to="/admin" className="text-sm font-medium text-primary hover:underline">
              Administrador
            </Link>
            <Link to="/" className="text-sm font-medium text-primary hover:underline">
              ← Início
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 lg:grid-cols-[1fr_20rem]">
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="relative w-full overflow-hidden rounded">
            <img
              src={plantaAsset.url}
              alt="Planta do bloco com os postos de trabalho numerados"
              className="w-full select-none"
            />
            {postos.map((p) => {
              const ativo = selecionado?.numero === p.numero;
              return (
                <button
                  key={p.numero}
                  type="button"
                  onClick={() => setSelecionado(p)}
                  aria-label={`Posto ${p.numero} — ${nomeDoPosto(p, turno)}`}
                  title={`${p.numero}. ${nomeDoPosto(p, turno)}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card text-[0.6rem] font-bold text-primary-foreground transition-transform hover:scale-125 ${
                    divCor[p.divisao]
                  } ${ativo ? "scale-125 marker-pulse ring-2 ring-ring" : "opacity-90"}`}
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    width: "clamp(16px, 1.7vw, 26px)",
                    height: "clamp(16px, 1.7vw, 26px)",
                  }}
                >
                  {p.numero}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-3 px-1 text-xs text-muted-foreground">
            {(Object.keys(divCor) as Divisao[]).map((d) => (
              <span key={d} className="inline-flex items-center gap-1.5">
                <span className={`size-2.5 rounded-full ${divCor[d]}`} />
                {d === "COMUM" ? "Área comum" : d}
              </span>
            ))}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-5">
            {selecionado ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Posto {selecionado.numero} ·{" "}
                  {selecionado.divisao === "COMUM" ? "Área comum" : selecionado.divisao}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-foreground">
                  {nomeDoPosto(selecionado, turno)}
                </h2>
                {turno === "tarde" && selecionado.nomeTarde && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Cadeira de {selecionado.nome} (manhã)
                  </p>
                )}
                {selecionado.itens.length > 0 ? (
                  <ul className="mt-4 space-y-2">
                    {selecionado.itens.map((i) => (
                      <li
                        key={i.tipo + i.numero}
                        className="flex items-center justify-between gap-3 rounded-md bg-secondary px-3 py-2"
                      >
                        <span className="text-sm text-secondary-foreground">{i.tipo}</span>
                        <span className="font-mono text-sm font-semibold text-foreground">
                          {i.numero}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">
                    {selecionado.vaga
                      ? "Mesa vaga — sem patrimônio atribuído."
                      : "Nenhum número de patrimônio cadastrado para este posto."}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Selecione um posto na planta para ver os números de patrimônio.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground">Itens sem posto fixo</h3>
            <ul className="mt-3 space-y-2">
              {itensComuns.map((i) => (
                <li key={i.numero + i.descricao} className="text-sm">
                  <span className="text-muted-foreground">
                    {i.divisao} · {i.descricao}
                  </span>
                  <span className="ml-2 font-mono font-semibold text-foreground">{i.numero}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
