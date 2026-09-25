import { createFileRoute } from '@tanstack/react-router';
import { useState, useMemo } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export const Route = createFileRoute('/finance')({
  head: () => ({
    meta: [
      { title: 'Ninja Profit — Financeiro em Tempo Real' },
      { name: 'description', content: 'Receita, investimento, lucro e ROAS das suas campanhas.' },
    ],
  }),
  component: FinancePage,
});

function FinancePage() {
  const [period, setPeriod] = useState('30d');

  const financialData = useMemo(() => {
    const data = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const revenue = Math.floor(Math.random() * 5000) + 3000;
      const spend = Math.floor(revenue * (0.3 + Math.random() * 0.2));
      data.push({
        date: date.toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' }),
        revenue,
        spend,
        profit: revenue - spend,
        roas: (revenue / spend).toFixed(2),
      });
    }
    return data;
  }, []);

  const totalRevenue = financialData.reduce((acc, d) => acc + d.revenue, 0);
  const totalSpend = financialData.reduce((acc, d) => acc + d.spend, 0);
  const totalProfit = totalRevenue - totalSpend;
  const avgRoas = (totalRevenue / totalSpend).toFixed(2);
  const margin = ((totalProfit / totalRevenue) * 100).toFixed(1);

  const channelSpend = [
    { channel: 'Google Ads', spend: 2500, revenue: 8200, fill: '#3b82f6' },
    { channel: 'Meta Ads', spend: 1800, revenue: 5400, fill: '#ff0033' },
    { channel: 'TikTok Ads', spend: 900, revenue: 2700, fill: '#00f7ff' },
    { channel: 'Organic', spend: 0, revenue: 1200, fill: '#00ff88' },
  ];

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA PROFIT • FINANCEIRO EM TEMPO REAL"
          title="Receita, Investimento e Lucro"
          detail="Acompanhe cada centavo da sua operação com precisão."
        />

        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          {[
            { label: 'Receita Total', value: `R$ ${(totalRevenue / 1000).toFixed(1)}k`, icon: DollarSign, color: 'text-green-300' },
            { label: 'Investimento', value: `R$ ${(totalSpend / 1000).toFixed(1)}k`, icon: TrendingDown, color: 'text-red-300' },
            { label: 'Lucro Líquido', value: `R$ ${(totalProfit / 1000).toFixed(1)}k`, icon: TrendingUp, color: 'text-yellow-300' },
            { label: 'ROAS Médio', value: `${avgRoas}x`, icon: Activity, color: 'text-blue-300' },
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

        {/* Revenue vs Spend */}
        <div className="grid gap-6 xl:grid-cols-2">
          <article className="rounded-2xl border border-white/10 bg-black/30 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Receita vs Investimento</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={financialData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00ff88" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00ff88" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff0033" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ff0033" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.5)" />
                <YAxis stroke="rgba(255,255,255,0.5)" />
                <Tooltip contentStyle={{ backgroundColor: '#0a0a14', border: '1px solid rgba(255,0,51,0.2)' }} />
                <Legend />
                <Area type="monotone" dataKey="revenue" stroke="#00ff88" fillOpacity={1} fill="url(#colorRevenue)" />
                <Area type="monotone" dataKey="spend" stroke="#ff0033" fillOpacity={1} fill="url(#colorSpend)" />
              </AreaChart>
            </ResponsiveContainer>
          </article>

          {/* Profit Margin */}
          <article className="rounded-2xl border border-white/10 bg-black/30 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Margem de Lucro</h3>
            <div className="flex flex-col items-center justify-center h-80">
              <div className="text-6xl font-bold text-yellow-300">{margin}%</div>
              <p className="mt-2 text-gray-400 text-sm">Margem de Lucro Líquida</p>
              <div className="mt-6 space-y-2 text-sm text-gray-300">
                <div>Receita: <span className="text-green-300 font-semibold">R$ {(totalRevenue / 1000).toFixed(1)}k</span></div>
                <div>Custos: <span className="text-red-300 font-semibold">R$ {(totalSpend / 1000).toFixed(1)}k</span></div>
                <div className="border-t border-white/10 pt-2 mt-2">Lucro: <span className="text-yellow-300 font-semibold">R$ {(totalProfit / 1000).toFixed(1)}k</span></div>
              </div>
            </div>
          </article>
        </div>

        {/* ROAS Trend */}
        <article className="rounded-2xl border border-white/10 bg-black/30 p-6">
          <h3 className="text-lg font-semibold text-white mb-4">ROAS (Return on Ad Spend)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={financialData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="date" stroke="rgba(255,255,255,0.5)" />
              <YAxis stroke="rgba(255,255,255,0.5)" />
              <Tooltip contentStyle={{ backgroundColor: '#0a0a14', border: '1px solid rgba(255,0,51,0.2)' }} />
              <Line type="monotone" dataKey="roas" stroke="#ff6600" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </article>

        {/* Channel Analysis */}
        <article className="rounded-2xl border border-white/10 bg-black/30 p-6">
          <h3 className="text-lg font-semibold text-white mb-6">Performance por Canal</h3>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {channelSpend.map((channel) => (
              <div key={channel.channel} className="rounded-lg border border-white/10 bg-black/50 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: channel.fill }} />
                  <p className="font-semibold text-white">{channel.channel}</p>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Investimento:</span>
                    <span className="text-white font-semibold">R$ {channel.spend.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Receita:</span>
                    <span className="text-green-300 font-semibold">R$ {channel.revenue.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2 mt-2">
                    <span className="text-gray-400">ROAS:</span>
                    <span className="text-yellow-300 font-semibold">{(channel.revenue / (channel.spend || 1)).toFixed(2)}x</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      </main>
    </AppShell>
  );
}