import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { contextValue } from "@/services/radar/globe-points";

/** Contexto do país (Banco Mundial): renda por habitante e % online. Só mostra números de linhas reais. */
export function CountryContextCard({ iso2 }: { iso2: string }) {
  const q = useQuery({
    queryKey: ["radar-context", iso2],
    queryFn: async () => {
      const { data, error } = await supabase.from("radar_globe_points").select("layer,value_num,value_window,last_collected_at").eq("iso2", iso2).in("layer", ["renda", "internet"]);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60 * 60 * 1000,
  });
  const info = useQuery({
    queryKey: ["radar-country-info", iso2],
    queryFn: async () => {
      const { data, error } = await supabase.from("radar_countries").select("currencies,languages,timezones").eq("iso2", iso2).maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 24 * 60 * 60 * 1000,
  });
  const row = (l: "renda" | "internet") => q.data?.find((r) => r.layer === l);
  const item = (l: "renda" | "internet", title: string) => {
    const r = row(l);
    const v = contextValue(l, r?.value_num == null ? null : Number(r.value_num));
    return (
      <div className="rounded-md border border-border/60 bg-card/60 p-3">
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className="mt-1 text-sm font-semibold text-foreground">{q.isError ? "não verificado" : v ? v.label : q.isLoading ? "carregando…" : "sem número"}</p>
        {r?.value_window ? <p className="text-[11px] text-muted-foreground">{r.value_window}</p> : null}
      </div>
    );
  };
  return (
    <section className="rounded-lg border border-border/60 bg-card/40 p-4" aria-label="Contexto do país">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">Contexto do país</h3>
        <span className="rounded border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">OBSERVADO · Banco Mundial</span>
      </div>
      <div className="grid grid-cols-2 gap-2">{item("renda", "Poder de compra")}{item("internet", "Pessoas online")}</div>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
        {([["Moeda", info.data?.currencies], ["Idioma", info.data?.languages], ["Fuso", info.data?.timezones?.slice(0, 2)]] as const).map(([t, v]) => (
          <div key={t} className="rounded-md border border-border/60 bg-card/60 p-2">
            <dt className="text-muted-foreground">{t}</dt>
            <dd className="mt-0.5 font-medium text-foreground">{info.isError ? "não verificado" : v && v.length ? v.join(", ") : info.isLoading ? "carregando…" : "sem dado"}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {[["Concorrência", "Precisa de uma fonte oficial de anúncios"], ["Mercado em queda", "Precisa de uma fonte oficial de tendência"]].map(([t, why]) => (
          <div key={t} className="rounded-md border border-dashed border-border/60 bg-card/30 p-3">
            <p className="text-xs text-muted-foreground">{t}</p>
            <p className="mt-1 text-[11px] uppercase tracking-wide text-muted-foreground">AGUARDANDO CONEXÃO</p>
            <p className="text-[11px] text-muted-foreground">{why}</p>
            <Link to="/conexoes" className="mt-2 inline-block rounded border border-border px-2 py-1 text-[11px] text-foreground hover:bg-muted">Conectar fonte</Link>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Contexto do país, não prova de venda. <a className="underline" href={`https://data.worldbank.org/country/${iso2}`} target="_blank" rel="noreferrer">Ver fonte</a></p>
    </section>
  );
}
