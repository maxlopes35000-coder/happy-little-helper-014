import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Radar, TrendingUp, AlertTriangle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { NinjaGlobe3D } from '@/components/ui/ninja-globe-3d';

export const Route = createFileRoute('/radar')({
  head: () => ({
    meta: [
      { title: 'Ninja Market Radar — Inteligência de Mercado' },
      { name: 'description', content: 'Sinais de mercado, oportunidades e tendências globais por país.' },
    ],
  }),
  component: RadarPage,
});

function RadarPage() {
  const [selectedCountry, setSelectedCountry] = useState<any>(null);

  const opportunities = [
    { market: 'Brasil', niche: 'Low-ticket eCommerce', volume: 'Alto', trend: 'Hot', seasonality: 'Black Friday' },
    { market: 'EUA', niche: 'Cursos Online', volume: 'Muito Alto', trend: 'Hot', seasonality: 'Ano novo' },
    { market: 'México', niche: 'Infoprodutos', volume: 'Médio', trend: 'Warm', seasonality: 'Navidad' },
    { market: 'Alemanha', niche: 'SaaS B2B', volume: 'Alto', trend: 'Warm', seasonality: 'Q4' },
  ];

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA MARKET RADAR • INTELIGÊNCIA GLOBAL"
          title="Sinais de Mercado e Oportunidades"
          detail="Identifique tendências em tempo real e oportunidades de crescimento por localidade."
        />

        {/* 3D Globe */}
        <div className="grid gap-6 xl:grid-cols-3 h-96">
          <div className="xl:col-span-2">
            <NinjaGlobe3D onCountrySelect={setSelectedCountry} />
          </div>

          {/* Insights Sidebar */}
          <article className="rounded-2xl border border-white/10 bg-black/30 p-6 overflow-y-auto">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Radar size={20} className="text-red-300" />
              Sinais Detectados
            </h3>
            <div className="space-y-3">
              {[
                { icon: '🔴', label: 'Demanda em Alta', detail: 'Picos de busca em infoprodutos' },
                { icon: '🟠', label: 'Sazonalidade', detail: 'Black Friday approach +15 dias' },
                { icon: '🔵', label: 'Competição', detail: 'Média-baixa em low-ticket' },
              ].map((signal, i) => (
                <div key={i} className="rounded-lg border border-white/10 bg-black/50 p-3">
                  <div className="flex items-start gap-2">
                    <span className="text-xl">{signal.icon}</span>
                    <div>
                      <p className="font-semibold text-white text-sm">{signal.label}</p>
                      <p className="text-xs text-gray-400">{signal.detail}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>

        {/* Opportunities Table */}
        <article className="rounded-2xl border border-white/10 bg-black/30 p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-green-300" />
            Oportunidades por Mercado
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-2 px-3 text-gray-400 font-semibold">Mercado</th>
                  <th className="text-left py-2 px-3 text-gray-400 font-semibold">Nicho</th>
                  <th className="text-left py-2 px-3 text-gray-400 font-semibold">Volume</th>
                  <th className="text-left py-2 px-3 text-gray-400 font-semibold">Tendência</th>
                  <th className="text-left py-2 px-3 text-gray-400 font-semibold">Sazonalidade</th>
                  <th className="text-center py-2 px-3 text-gray-400 font-semibold">Ação</th>
                </tr>
              </thead>
              <tbody>
                {opportunities.map((opp, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition">
                    <td className="py-3 px-3 text-white font-semibold">{opp.market}</td>
                    <td className="py-3 px-3 text-gray-300">{opp.niche}</td>
                    <td className="py-3 px-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                        opp.volume === 'Muito Alto' ? 'bg-red-500/20 text-red-300' :
                        opp.volume === 'Alto' ? 'bg-orange-500/20 text-orange-300' :
                        'bg-blue-500/20 text-blue-300'
                      }`}>
                        {opp.volume}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                        opp.trend === 'Hot' ? 'bg-red-500/20 text-red-300' : 'bg-orange-500/20 text-orange-300'
                      }`}>
                        {opp.trend}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-gray-300">{opp.seasonality}</td>
                    <td className="py-3 px-3 text-center">
                      <button className="px-3 py-1 rounded-lg bg-red-500/20 text-red-300 hover:bg-red-500/30 transition text-xs font-semibold">
                        Explorar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </main>
    </AppShell>
  );
}