import { createFileRoute, Link } from "@tanstack/react-router";
import { itensComuns, divisoes } from "@/data/patrimonio";
import { usePostos } from "@/lib/patrimonio-overrides";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Controle de Patrimônio · CGAUX" },
      {
        name: "description",
        content:
          "Consulte mesas, teclados, gavetas e armários por posto de trabalho na planta do bloco CGAUX, COTDI, COPBA e DIPBA.",
      },
      { property: "og:title", content: "Controle de Patrimônio · CGAUX" },
      {
        property: "og:description",
        content: "Planta interativa com o número de patrimônio de cada posto de trabalho.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { postos } = usePostos();
  const totalItens = postos.reduce((s, p) => s + p.itens.length, 0) + itensComuns.length;
  const ocupados = postos.filter((p) => !p.vaga).length;

  return (
    <main className="min-h-screen bg-background">
      <section className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Gestão interna
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
            Controle de Patrimônio
          </h1>
          <p className="mt-4 max-w-xl text-base opacity-80">
            Planta interativa do bloco. Clique em um posto de trabalho para ver o número de
            patrimônio da mesa, do teclado, da gaveta e do armário.
          </p>
          <Link
            to="/planta"
            className="mt-8 inline-flex items-center gap-2 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
          >
            Abrir a planta
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-14">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: "Postos mapeados", value: postos.length },
            { label: "Postos ocupados", value: ocupados },
            { label: "Itens patrimoniados", value: totalItens },
          ].map((s) => (
            <div key={s.label} className="rounded-lg border border-border bg-card p-6">
              <p className="text-3xl font-bold text-foreground">{s.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-14 text-xl font-semibold text-foreground">Divisões do bloco</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {divisoes.map((d) => (
            <span
              key={d.id}
              className="rounded-full border border-border bg-secondary px-4 py-1.5 text-sm font-medium text-secondary-foreground"
            >
              {d.label}
            </span>
          ))}
        </div>
      </section>
    </main>
  );
}
