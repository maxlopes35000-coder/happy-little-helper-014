import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileImage, Film, Search, Upload } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

type Asset = { id: string; name: string; type: string; url: string };

export const Route = createFileRoute("/ad-library")({ component: AdLibraryPage });

function AdLibraryPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => assets.filter((a) => a.name.toLowerCase().includes(query.toLowerCase())), [assets, query]);

  function importAssets(files: FileList | null) {
    if (!files) return;
    const next = Array.from(files).map((file) => ({ id: crypto.randomUUID(), name: file.name, type: file.type, url: URL.createObjectURL(file) }));
    setAssets((current) => [...current, ...next]);
  }

  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
    <PageHeader eyebrow="NINJA AD LIBRARY" title="Biblioteca de Criativos" description="Central de ativos para revisar imagens e vídeos de anúncios antes do handoff para campanhas. Arquivos importados ficam disponíveis nesta sessão." />
    <section className="mt-6 rounded-2xl border border-red-400/20 bg-black/25 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block flex-1"><Search size={16} className="absolute left-3 top-3.5 text-slate-500" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar criativo..." className="h-11 w-full rounded-xl border border-white/10 bg-black/30 pl-10 pr-3 text-sm text-white placeholder:text-slate-600" /></label>
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white hover:bg-red-400"><Upload size={16}/> Importar criativos<input type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => importAssets(e.target.files)} /></label>
      </div>
    </section>
    <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {filtered.map((asset) => <article key={asset.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D0F16]">
        <div className="aspect-video bg-black/50">{asset.type.startsWith("video/") ? <video src={asset.url} controls className="h-full w-full object-cover"/> : <img src={asset.url} alt={asset.name} className="h-full w-full object-cover"/>}</div>
        <div className="flex items-center gap-3 p-4"><span className="text-red-300">{asset.type.startsWith("video/") ? <Film size={18}/> : <FileImage size={18}/>}</span><p className="truncate text-sm text-white">{asset.name}</p></div>
      </article>)}
      {filtered.length === 0 && <div className="col-span-full rounded-2xl border border-dashed border-white/15 p-10 text-center"><p className="text-sm text-slate-400">Nenhum criativo encontrado.</p><p className="mt-2 text-xs text-slate-600">Importe imagens ou vídeos para começar a biblioteca.</p></div>}
    </section>
  </main></AppShell>;
}