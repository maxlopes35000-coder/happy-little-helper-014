import { useMemo } from "react";
import { Globe2, Info, MapPin, Clock3, Coins } from "lucide-react";
import {
  COUNTRY_OPTIONS,
  LOCALE_OPTIONS,
  TIMEZONE_OPTIONS,
  useLocaleSettings,
  setLocaleSettings,
  type NinjaCurrency,
  formatDateTimeLocalized,
} from "@/i18n/runtime";
import { resolvePaymentRoute } from "@/services/ninja-global-payment-router";

export function GlobalizationSettingsPanel() {
  const settings = useLocaleSettings();
  const route = useMemo(() => resolvePaymentRoute({ countryCode: settings.country, currency: settings.currency }), [settings.country, settings.currency]);

  return (
    <section className="mt-4 rounded-2xl border border-red-500/20 bg-black/25 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-mono tracking-[.2em] text-red-300">C14 · GLOBALIZAÇÃO</p>
          <h2 className="mt-1 text-lg font-semibold text-white">Idioma, moeda, país e fuso horário</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-400">Preferências reais do ambiente. A troca altera formatação e o idioma suportado pelos componentes internacionalizados; não cria conexões externas.</p>
        </div>
        <Globe2 className="h-5 w-5 text-red-300" />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <label className="rounded-xl border border-white/10 p-3">
          <span className="flex items-center gap-2 text-xs font-medium text-white"><Globe2 className="h-3.5 w-3.5" />Idioma</span>
          <select value={settings.locale} onChange={(e) => setLocaleSettings({ locale: e.target.value as typeof settings.locale })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-2 text-sm text-white">
            {LOCALE_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          <span className="mt-2 block text-[11px] text-slate-500">Recomendado: Português (Brasil).</span>
        </label>

        <label className="rounded-xl border border-white/10 p-3">
          <span className="flex items-center gap-2 text-xs font-medium text-white"><MapPin className="h-3.5 w-3.5" />País padrão</span>
          <select value={settings.country} onChange={(e) => { const country = e.target.value as typeof settings.country; const currency = COUNTRY_OPTIONS.find((item) => item.value === country)?.currency; setLocaleSettings({ country, ...(currency ? { currency } : {}) }); }} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-2 text-sm text-white">
            {COUNTRY_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label} ({item.currency})</option>)}
          </select>
          <span className="mt-2 block text-[11px] text-slate-500">Não altera obrigações fiscais nem inventa regras tributárias.</span>
        </label>

        <label className="rounded-xl border border-white/10 p-3">
          <span className="flex items-center gap-2 text-xs font-medium text-white"><Coins className="h-3.5 w-3.5" />Moeda de exibição</span>
          <select value={settings.currency} onChange={(e) => setLocaleSettings({ currency: e.target.value as NinjaCurrency })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-2 text-sm text-white">
            {["BRL","USD","CAD","MXN","EUR","GBP"].map((currency) => <option key={currency} value={currency}>{currency}</option>)}
          </select>
          <span className="mt-2 block text-[11px] text-slate-500">Moeda de apresentação; valores observados continuam com sua moeda de origem.</span>
        </label>

        <label className="rounded-xl border border-white/10 p-3">
          <span className="flex items-center gap-2 text-xs font-medium text-white"><Clock3 className="h-3.5 w-3.5" />Fuso horário</span>
          <select value={settings.timezone} onChange={(e) => setLocaleSettings({ timezone: e.target.value })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-2 text-sm text-white">
            {TIMEZONE_OPTIONS.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
          </select>
          <span className="mt-2 block text-[11px] text-slate-500">Relatórios e horários formatados usam este fuso, nunca UTC cru.</span>
        </label>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-white"><Info className="h-3.5 w-3.5 text-red-300" />Roteamento de pagamento</p>
          <p className="mt-2 text-xs text-slate-400">Rota calculada pela arquitetura existente para país/moeda; disponibilidade real do provedor continua dependente de conexão verificada.</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <span className="rounded-lg border border-white/10 p-2"><b className="text-white">Provedor</b><br />{route.provider === "mercado_pago" ? "Mercado Pago" : "Stripe"}</span>
            <span className="rounded-lg border border-white/10 p-2"><b className="text-white">Moeda</b><br />{route.currency}</span>
            <span className="rounded-lg border border-white/10 p-2"><b className="text-white">Métodos</b><br />{route.methods.join(", ")}</span>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-xs font-semibold text-white">Prévia do fuso</p>
          <p className="mt-2 font-mono text-sm text-red-200">{formatDateTimeLocalized(new Date())}</p>
          <p className="mt-1 text-[11px] text-slate-500">Exemplo local do navegador. Não é um evento de negócio observado.</p>
        </div>
      </div>
    </section>
  );
}
