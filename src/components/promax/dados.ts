import type { Comp } from './motor';

// Catálogo: 21 comportamentos. Categorias diferentes nunca se repetem em seguida.
export const COMPORTAMENTOS: Comp[] = [
  // D4 · movimentos radicais (braços e pernas abrem) + viagem por teleporte
  { id: 'estrela',    cat: 'rad1', dur: [2400, 3200], peso: 3, recarga: 140000, noite: 0.3 },
  { id: 'poder',      cat: 'rad2', dur: [2600, 3400], peso: 3, recarga: 150000, noite: 0.3 },
  { id: 'espacate',   cat: 'rad3', dur: [2000, 2800], peso: 3, recarga: 150000, noite: 0.3 },
  { id: 'paradamao',  cat: 'rad4', dur: [3000, 4400], peso: 2, recarga: 180000, noite: 0.3 },
  { id: 'chute',      cat: 'rad5', dur: [1600, 2200], peso: 3, recarga: 120000, noite: 0.3, rotas: { campaign: 1.5 } },
  { id: 'lutasombra', cat: 'rad6', dur: [3200, 4600], peso: 2, recarga: 160000, noite: 0.3, rotas: { campaign: 1.5 } },
  { id: 'teleporte',  cat: 'via5', dur: [1000, 1400], peso: 4, recarga: 60000 },
  { id: 'olhar',     cat: 'olhar',   dur: [2800, 4200], peso: 10, recarga: 15000 , depois: ['espiar'] },
  { id: 'espiar',    cat: 'vigia',   dur: [2800, 3800], peso: 6,  recarga: 30000 , depois: ['acenar'] },
  { id: 'cocar',     cat: 'gesto',   dur: [2400, 3200], peso: 6,  recarga: 40000 },
  { id: 'acenar',    cat: 'social',  dur: [2000, 2800], peso: 6,  recarga: 50000 },
  { id: 'positivo',  cat: 'social2', dur: [1800, 2400], peso: 3,  recarga: 120000 },
  { id: 'alongar',   cat: 'corpo',   dur: [2600, 3400], peso: 7,  recarga: 45000 , depois: ['bocejar'] },
  { id: 'bocejar',   cat: 'cansaco', dur: [2200, 2800], peso: 5,  recarga: 60000 , noite: 3 },
  { id: 'shuriken',  cat: 'truque',  dur: [4200, 6000], peso: 7,  recarga: 90000 , rotas: { radar: 1.6, 'ad-library': 1.4 } },
  { id: 'clone',     cat: 'truque2', dur: [2400, 3200], peso: 3,  recarga: 150000 },
  { id: 'fumaca',    cat: 'truque3', dur: [2200, 3000], peso: 3,  recarga: 180000 },
  { id: 'meditar',   cat: 'calma',   dur: [5000, 8000], peso: 6,  recarga: 90000 , noite: 1.5, rotas: { conversa: 1.4 } },
  { id: 'cha',       cat: 'calma',   dur: [4200, 6000], peso: 5,  recarga: 120000 },
  { id: 'estrelas',  cat: 'calma',   dur: [4000, 5600], peso: 4,  recarga: 120000 , noite: 3 },
  { id: 'ler',       cat: 'estudo',  dur: [4500, 6500], peso: 7,  recarga: 60000 , rotas: { seo: 1.6, demand: 1.4, conversa: 1.2 } },
  { id: 'pular',     cat: 'energia', dur: [1100, 1500], peso: 6,  recarga: 40000 },
  { id: 'mortal',    cat: 'energia', dur: [1400, 1800], peso: 3,  recarga: 140000 },
  { id: 'dancar',    cat: 'energia', dur: [3200, 4800], peso: 4,  recarga: 100000, noite: 0.3, ciclo: 900 },
  { id: 'postura',   cat: 'pose',    dur: [2800, 3600], peso: 6,  recarga: 60000 },
  { id: 'equilibrio',cat: 'pose',    dur: [3000, 4200], peso: 4,  recarga: 90000 },
  { id: 'afiar',     cat: 'oficio',  dur: [3600, 5200], peso: 5,  recarga: 90000 , rotas: { campanha: 1.5 } },
  { id: 'dormir',    cat: 'sono',    dur: [7000, 12000],peso: 2,  recarga: 240000, noite: 8 },
];

// Dicas por tela (texto fixo, só orientação sobre como a plataforma funciona; nunca números).
export const DICAS: Record<string, string[]> = {
  radar: [
    'O globo só acende onde existe sinal real. Sem dado, ele fica parado de propósito.',
    'Clique no selo de qualquer número para ver de onde ele vem e quando foi coletado.',
    'Filtre por Digital ou Físico para não misturar infoproduto com produto de entrega.',
  ],
  'demand-finder': [
    'Verde é demanda boa, amarelo é média, vermelho é fraca. Olhe também a faixa de lance.',
    'Busca grande com concorrência alta nem sempre é boa. Compare antes de gastar.',
  ],
  'oportunidades-renda': [
    'Passe cada oportunidade pelo checklist contra golpes antes de gastar tempo.',
    'Chegar primeiro ajuda, mas só depois de conferir a fonte oficial.',
  ],
  'ad-library': [
    'Anúncio rodando há muito tempo é sinal de que alguém segue pagando. É sinal, não prova de lucro.',
    'Muitos anúncios ativos do mesmo produto indicam mercado disputado.',
  ],
  'conversa-ia': [
    'Mande o link do seu anúncio e peça a nota dos 3 primeiros segundos.',
    'Crie um projeto para cada produto. A memória fica organizada.',
  ],
  seo: ['Publicar é grátis, mas quem decide quando indexar é o Google. Sem promessa de posição.'],
  padrao: [
    'Todo número tem um selo: OBSERVADO, MANUAL, ESTIMADO ou DEMONSTRAÇÃO. Confira sempre.',
    'Dúvida rápida? É só clicar em mim.',
    'Antes de gastar em anúncio, confira o Teto de Risco.',
  ],
};

export function tela(rota: string): string {
  const m: [string, string][] = [['radar', 'Radar de Mercado'], ['demand', 'Demanda'], ['oportunidades', 'Oportunidades de renda'],
    ['ad-library', 'Biblioteca de Anúncios'], ['conversa', 'Ninja AI'], ['seo', 'Sites e SEO']];
  return (m.find(([k]) => rota.includes(k)) || ['', 'Painel'])[1];
}
export function dicasDa(rota: string): string[] {
  const k = Object.keys(DICAS).find(k => k !== 'padrao' && rota.includes(k));
  return [...(k ? DICAS[k] ?? [] : []), ...(DICAS.padrao ?? [])];
}
