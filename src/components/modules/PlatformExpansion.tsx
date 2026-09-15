import { useState } from "react";
import { Bot, CreditCard, LayoutTemplate, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import { VisualMissionStrip } from "./VisualMissionStrip";

type ModuleKey = "creator" | "pay" | "strategist";

const modules = {
  creator: {
    label: "NINJA CREATOR STUDIO",
    icon: Wand2,
    title: "Creative production and page building",
    description: "A focused workspace for conversion creatives and sales pages created inside NINJA PROMAX.",
    features: [
      "Creative formats: 1:1, 9:16 and 16:9",
      "Conversion-first templates by funnel stage",
      "Page sections: hero, proof, offer, FAQ, CTA and guarantee",
      "Real-order social proof only",
    ],
  },
  pay: {
    label: "NINJA PAY GLOBAL",
    icon: CreditCard,
    title: "Country-aware payment routing",
    description: "Checkout architecture chooses a compatible provider without storing card data in the platform.",
    features: [
      "Brazil routing: Mercado Pago adapters",
      "International routing: Stripe adapters",
      "Manual fallback when location cannot be detected",
      "Refunds and webhooks stay inside the provider adapter boundary",
    ],
  },
  strategist: {
    label: "NINJA AI STRATEGIST",
    icon: Bot,
    title: "Business-context marketing intelligence",
    description: "AI recommendations are designed around products, campaigns and observed metrics inside the account.",
    features: [
      "Copy and creative suggestions tied to a business objective",
      "Campaign diagnosis from available account evidence",
      "Next-test suggestions instead of generic promises",
      "Honesty guardrails for benefits, proof and scarcity",
    ],
  },
} as const;

export function PlatformExpansion() {
  const [active, setActive] = useState<ModuleKey>("creator");
  const current = modules[active];
  const Icon = current.icon;

  return (
    <section className="mt-6 rounded-2xl border border-red-400/20 bg-gradient-to-br from-red-500/[.07] via-black/35 to-black/30 p-5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs tracking-[.22em] text-red-300">NEXT PLATFORM LAYER</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Creator, Payments and AI Strategy</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
            These modules extend the operational foundation already visible in the Command Center.
            Live integrations remain clearly marked until provider credentials and production configuration exist.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={16} className="text-red-300" />
          Provider boundaries and real-data rules preserved
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {(Object.keys(modules) as ModuleKey[]).map((key) => {
          const item = modules[key];
          const ItemIcon = item.icon;
          const selected = key === active;
          return (
            <button
              key={key}
              onClick={() => setActive(key)}
              className={`rounded-xl border p-4 text-left transition ${
                selected
                  ? "border-red-400/45 bg-red-500/[.10]"
                  : "border-white/10 bg-black/20 hover:border-red-400/25"
              }`}
            >
              <ItemIcon size={19} className={selected ? "text-red-200" : "text-slate-400"} />
              <p className="mt-3 text-xs tracking-[.14em] text-slate-500">{item.label}</p>
              <p className="mt-2 text-sm font-medium text-white">{item.title}</p>
            </button>
          );
        })}
      </div>

      <article className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-red-400/20 bg-red-500/[.08] p-3 text-red-200">
            <Icon size={22} />
          </div>
          <div>
            <p className="text-xs tracking-[.18em] text-red-300">{current.label}</p>
            <h3 className="mt-1 text-xl font-semibold text-white">{current.title}</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{current.description}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {current.features.map((feature) => (
            <div key={feature} className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[.02] p-3 text-sm text-slate-300">
              <Sparkles size={15} className="shrink-0 text-red-300" />
              {feature}
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-400">
            <LayoutTemplate size={16} />
            Open module workspace
          </button>
          <span className="self-center text-xs text-slate-500">Workspace UI foundation — provider actions require real configuration.</span>
        </div>
      </article>

      <VisualMissionStrip />
    </section>
  );
}
