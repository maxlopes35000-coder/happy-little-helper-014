import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock3, ArrowLeft, LockKeyhole } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { navigationRegistry, moduleHref, tabStatus } from "@/config/navigation-registry";

type Search = { aba?: string | undefined };

export const Route = createFileRoute("/em-breve/$moduleId")({
  validateSearch: (search: Record<string, unknown>): Search => ({ aba: typeof search.aba === "string" ? search.aba : undefined }),
  head: () => ({
    meta: [
      { title: "Em breve — NINJA PROMAX" },
      { name: "description", content: "O que esta parte da NINJA PROMAX vai fazer quando estiver pronta e do que ela depende." },
      { property: "og:title", content: "Em breve — NINJA PROMAX" },
      { property: "og:description", content: "O que esta parte da NINJA PROMAX vai fazer quando estiver pronta e do que ela depende." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SoonPage,
});

function SoonPage() {
  const { moduleId } = Route.useParams();
  const { aba } = Route.useSearch();
  const module = navigationRegistry.find((m) => m.id === moduleId);
  const tab = aba ? module?.tabs?.find((t) => t.id === aba) : undefined;
  const title = tab ? `${module?.label} · ${tab.label}` : module?.label ?? "Área não encontrada";
  const note = tab?.soonNote ?? module?.soonNote ?? module?.description ?? "Esta área não existe no registro de módulos.";
  const block = tab?.block ?? module?.block;
  const readyTabs = module ? (module.tabs ?? []).filter((t) => tabStatus(module, t) !== "soon" && t.to) : [];

  return (
    <AppShell>
      <main className="mx-auto max-w-3xl p-4 sm:p-6 lg:p-10">
        <div className="rounded-2xl border border-white/10 bg-[#0D0E12] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl border border-red-400/30 text-red-300"><LockKeyhole size={20} /></span>
            <div className="min-w-0">
              <p className="font-mono text-[10px] tracking-[.2em] text-red-300">EM BREVE{block ? ` · BLOCO ${block}` : ""}</p>
              <h1 className="mt-1 truncate text-xl font-semibold text-white sm:text-2xl">{title}</h1>
            </div>
          </div>

          <section className="mt-6">
            <h2 className="text-sm font-semibold text-slate-200">O que vai fazer</h2>
            <p className="mt-2 text-sm leading-7 text-slate-400">{note}</p>
          </section>

          <section className="mt-6 rounded-xl border border-white/5 bg-black/30 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-200"><Clock3 size={15} className="text-[#FF6600]" />Por que ainda não está aberto</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Só liberamos uma tela quando ela tem dados reais (ou um estado vazio honesto), funciona no celular e no computador e não depende de conexão simulada.
              {block ? ` Ela entra no bloco ${block} do plano de execução.` : ""}
            </p>
          </section>

          {readyTabs.length > 0 && (
            <section className="mt-6">
              <h2 className="text-sm font-semibold text-slate-200">Já disponível neste espaço</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {readyTabs.map((t) => (
                  <Link key={t.id} to={t.to as never} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:border-red-400/30 hover:text-white">{t.label}</Link>
                ))}
              </div>
            </section>
          )}

          <div className="mt-8">
            <Link to={(module && module.status !== "soon" ? moduleHref(module) : "/dashboard") as never} className="inline-flex items-center gap-2 rounded-lg border border-red-400/25 px-4 py-2 text-sm text-slate-200 hover:bg-red-500/[.06]">
              <ArrowLeft size={15} />Voltar
            </Link>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
