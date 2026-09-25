import { createFileRoute } from '@tanstack/react-router';
import { useState, useEffect, useMemo } from 'react';
import { Activity, TrendingUp, Eye, MousePointer2, Target, RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/track')({
  head: () => ({
    meta: [
      { title: 'Ninja Track — Tracking em Tempo Real' },
      { name: 'description', content: 'Eventos, sessões, UTMs e conversões do seu negócio digital.' },
    ],
  }),
  component: TrackPage,
});

function TrackPage() {
  const [timeframe, setTimeframe] = useState('7d');
  const [liveEvents, setLiveEvents] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({
    totalEvents: 0,
    totalSessions: 0,
    totalConversions: 0,
    avgSessionDuration: 0,
    conversionRate: 0,
  });

  // Mock data for charts
  const chartData = useMemo(() => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      data.push({
        date: date.toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' }),
        events: Math.floor(Math.random() * 1000) + 500,
        conversions: Math.floor(Math.random() * 50) + 20,
        sessions: Math.floor(Math.random() * 300) + 150,
        revenue: Math.floor(Math.random() * 5000) + 2000,
      });
    }
    return data;
  }, []);

  const funnelData = [
    { step: 'Impressões', value: 10000, percentage: '100%' },
    { step: 'Cliques', value: 2500, percentage: '25%' },
    { step: 'Landing', value: 1800, percentage: '72%' },
    { step: 'Leads', value: 450, percentage: '25%' },
    { step: 'Checkout', value: 135, percentage: '30%' },
    { step: 'Conversões', value: 89, percentage: '66%' },
  ];

  const utmSources = [
    { source: 'google_ads', clicks: 1200, conversions: 48, roas: 3.2 },
    { source: 'facebook_ads', clicks: 850, conversions: 25, roas: 2.1 },
    { source: 'organic', clicks: 450, conversions: 16, roas: 1.8 },
    { source: 'direct', clicks: 280, conversions: 14, roas: 2.5 },
    { source: 'email', clicks: 180, conversions: 8, roas: 1.5 },
  ];

  useEffect(() => {
    // Mock live updates
    setLiveEvents([
      { id: 1, type: 'event', user: 'user_123', action: 'page_view', timestamp: new Date().toLocaleTimeString() },
      { id: 2, type: 'conversion', user: 'user_456', action: 'purchase', timestamp: new Date().toLocaleTimeString() },
      { id: 3, type: 'event', user: 'user_789', action: 'click_button', timestamp: new Date().toLocaleTimeString() },
    ]);
    setMetrics({
      totalEvents: 12487,
      totalSessions: 3421,
      totalConversions: 89,
      avgSessionDuration: 287,
      conversionRate: 2.6,
    });
  }, []);

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA TRACK • TRACKING EM TEMPO REAL"
          title="Eventos, Sessões e Conversões"
          detail="Rastreie cada movimento do seu cliente do clique até a venda."
        />

        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-5">
          {[
            { label: 'Eventos', value: metrics.totalEvents.toLocaleString(), icon: Activity, color: 'text-red-300' },
            { label: 'Sessões', value: metrics.totalSessions.toLocaleString(), icon: Eye, color: 'text-blue-300' },
            { label: 'Conversões', value: metrics.totalConversions, icon: Target, color: 'text-green-300' },
            { label: 'Dur. Média', value: `${metrics.avgSessionDuration}s`, icon: TrendingUp, color: 'text-yellow-300' },
            { label: 'Taxa Conv.', value: `${metrics.conversionRate}%`, icon: MousePointer2, color: 'text-purple-300' },
          ].map(({ label, value, icon: Icon, color }) => (
            <article key={label} className="rounded-2xl border border-white/10 bg-black/40 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-gray-400 tracking-widest uppercase">{label}</p>
                  <p className="mt-2 text-2xl font-bold text-white">{value}</p>
                </div>
                <Icon className={`${color} opacity-60`} size={24} />
              </div>
            </article>
          ))}
        </div>

        {/* Charts */}
        <div className="grid gap-6 xl:grid-cols-2">
          {/* Events Over Time */}
          <article className="rounded-2xl border border-white/10 bg-black/30 p-6">
            <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-4">
              <Activity size={20} className="text-red-300" />
              Eventos nos últimos 7 dias
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.5)" />
                <YAxis stroke="rgba(255,255,255,0.5)" />
                <Tooltip contentStyle={{ backgroundColor: '#0a0a14', border: '1px solid rgba(255,0,51,0.2)' }} />
                <Legend />
                <Line type="monotone" dataKey="events" stroke="#ff0033" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="conversions" stroke="#00ff88" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </article>

          {/* UTM Sources */}
          <article className="rounded-2xl border border-white/10 bg-black/30 p-6">
            <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-4">
              <TrendingUp size={20} className="text-blue-300" />
              ROAS por Fonte
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={utmSources}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="source" stroke="rgba(255,255,255,0.5)" />
                <YAxis stroke="rgba(255,255,255,0.5)" />
                <Tooltip contentStyle={{ backgroundColor: '#0a0a14', border: '1px solid rgba(255,0,51,0.2)' }} />
                <Legend />
                <Bar dataKey="roas" fill="#ff6600" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </article>
        </div>

        {/* Funnel Analysis */}
        <article className="rounded-2xl border border-white/10 bg-black/30 p-6">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-4">
            <MousePointer2 size={20} className="text-green-300" />
            Funil de Conversão
          </h3>
          <div className="space-y-3">
            {funnelData.map((item, i) => (
              <div key={item.step} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-300">{item.step}</span>
                  <span className="text-white font-semibold">{item.value.toLocaleString()} • {item.percentage}</span>
                </div>
                <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-500 to-orange-500"
                    style={{ width: item.percentage }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* UTM Tracking Table */}
        <article className="rounded-2xl border border-white/10 bg-black/30 p-6 overflow-x-auto">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-4">
            <RefreshCw size={20} className="text-yellow-300" />
            UTM Tracking por Fonte
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left py-2 px-3 text-gray-400 font-semibold">Fonte</th>
                <th className="text-right py-2 px-3 text-gray-400 font-semibold">Cliques</th>
                <th className="text-right py-2 px-3 text-gray-400 font-semibold">Conversões</th>
                <th className="text-right py-2 px-3 text-gray-400 font-semibold">ROAS</th>
              </tr>
            </thead>
            <tbody>
              {utmSources.map((row) => (
                <tr key={row.source} className="border-b border-white/5 hover:bg-white/5 transition">
                  <td className="py-3 px-3 text-white capitalize">{row.source.replace('_', ' ')}</td>
                  <td className="py-3 px-3 text-right text-gray-300">{row.clicks.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right text-green-300 font-semibold">{row.conversions}</td>
                  <td className="py-3 px-3 text-right text-red-300 font-semibold">{row.roas.toFixed(2)}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      </main>
    </AppShell>
  );
}