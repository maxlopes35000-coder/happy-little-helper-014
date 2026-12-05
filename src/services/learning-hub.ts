/** Learning Hub local-first: trilhas curtas com fontes oficiais e progresso local.
 * O progresso fica neste navegador; sincronização por projeto exige backend e continua pendente.
 */
export type LearningLesson = { id: string; title: string; objective: string; practice: string; minutes: number; sourceLabel: string; sourceUrl: string };
export type LearningTrack = { id: string; title: string; description: string; level: "iniciante" | "intermediario"; lessons: readonly LearningLesson[] };
export type LearningProgress = { version: 1; completedLessonIds: string[]; updatedAt: string | null };
export const LEARNING_STORAGE_KEY = "ninja-learning-progress:v1";
export const LEARNING_TRACKS: readonly LearningTrack[] = [
 { id:"fundamentos-marketing", title:"Fundamentos de marketing digital", description:"Entenda público, proposta de valor, funil e medição antes de investir em tráfego.", level:"iniciante", lessons:[
  {id:"fm-publico",title:"Defina o público e a dor",objective:"Descrever quem compra, qual problema tenta resolver e em que contexto.",practice:"Escreva um perfil de público e três dores observáveis, sem inventar pesquisa.",minutes:15,sourceLabel:"HubSpot Academy",sourceUrl:"https://academy.hubspot.com/"},
  {id:"fm-proposta",title:"Construa uma proposta de valor",objective:"Explicar para quem é a oferta, o que entrega e por que é relevante.",practice:"Escreva uma frase de proposta e liste as evidências que a sustentam.",minutes:15,sourceLabel:"Shopify Learn",sourceUrl:"https://www.shopify.com/learn"},
  {id:"fm-funil",title:"Mapeie o funil",objective:"Separar descoberta, consideração, conversão e pós-venda.",practice:"Desenhe uma etapa por linha e defina um evento mensurável para cada uma.",minutes:20,sourceLabel:"HubSpot Academy",sourceUrl:"https://academy.hubspot.com/"},
  {id:"fm-metricas",title:"Escolha métricas confiáveis",objective:"Distinguir visitas, leads, pedidos, pagamentos e receita líquida.",practice:"Defina fonte, período e regra de contagem para cada indicador.",minutes:20,sourceLabel:"Google Skillshop",sourceUrl:"https://skillshop.withgoogle.com/"},
 ]},
 {id:"produto-digital",title:"Criação de produto digital",description:"Transforme conhecimento e pesquisa em um entregável claro e verificável.",level:"iniciante",lessons:[
  {id:"pd-validacao",title:"Valide o problema antes do produto",objective:"Separar hipótese de evidência e buscar sinais reais de interesse.",practice:"Registre cinco perguntas de validação e quais respostas mudariam sua decisão.",minutes:20,sourceLabel:"Shopify Learn",sourceUrl:"https://www.shopify.com/learn"},
  {id:"pd-escopo",title:"Defina o escopo do entregável",objective:"Descrever conteúdo, formato, limites e resultado que o material realmente oferece.",practice:"Crie um índice e uma lista explícita do que não está incluído.",minutes:20,sourceLabel:"HubSpot Academy",sourceUrl:"https://academy.hubspot.com/"},
  {id:"pd-qualidade",title:"Revise qualidade e direitos",objective:"Verificar precisão, originalidade, acessibilidade e direitos de uso.",practice:"Faça uma revisão de fontes, imagens, licenças e promessas comerciais.",minutes:25,sourceLabel:"Creative Commons",sourceUrl:"https://creativecommons.org/"},
 ]},
 {id:"trafego-analise",title:"Tráfego pago e análise responsável",description:"Aprenda a configurar, acompanhar e avaliar campanhas sem confundir estimativa com resultado.",level:"intermediario",lessons:[
  {id:"ta-google",title:"Conheça o Google Ads",objective:"Entender campanhas, objetivos, segmentação e políticas do Google.",practice:"Monte um rascunho sem publicar e confira as políticas do anúncio.",minutes:25,sourceLabel:"Google Skillshop",sourceUrl:"https://skillshop.withgoogle.com/"},
  {id:"ta-meta",title:"Conheça o Meta Ads",objective:"Entender estrutura de campanha, conjunto, anúncio e públicos.",practice:"Desenhe a estrutura de uma campanha de teste sem ativar orçamento.",minutes:25,sourceLabel:"Meta Blueprint",sourceUrl:"https://www.facebook.com/business/learn"},
  {id:"ta-teste",title:"Planeje um teste com teto de risco",objective:"Definir hipótese, limite de perda, janela e critério de interrupção.",practice:"Escreva o teto de risco e a condição de pausa antes de qualquer publicação.",minutes:20,sourceLabel:"Google Skillshop",sourceUrl:"https://skillshop.withgoogle.com/"},
  {id:"ta-leitura",title:"Leia resultados sem exagerar conclusões",objective:"Considerar volume, período, atribuição, reembolsos e incerteza.",practice:"Separe fatos observados, estimativas e perguntas ainda sem resposta.",minutes:20,sourceLabel:"Meta Blueprint",sourceUrl:"https://www.facebook.com/business/learn"},
 ]},
];
export const EMPTY_LEARNING_PROGRESS: LearningProgress = {version:1,completedLessonIds:[],updatedAt:null};
const VALID_IDS = new Set(LEARNING_TRACKS.flatMap((track)=>track.lessons.map((lesson)=>lesson.id)));
export function parseLearningProgress(raw:string|null):LearningProgress {
 if(!raw)return {...EMPTY_LEARNING_PROGRESS};
 try { const value=JSON.parse(raw) as Partial<LearningProgress>; if(value.version!==1||!Array.isArray(value.completedLessonIds))return {...EMPTY_LEARNING_PROGRESS};
 const completedLessonIds=[...new Set(value.completedLessonIds.filter((id):id is string=>typeof id==="string"&&VALID_IDS.has(id)))];
 return {version:1,completedLessonIds,updatedAt:typeof value.updatedAt==="string"?value.updatedAt:null};
 } catch {return {...EMPTY_LEARNING_PROGRESS};}
}
export function toggleLearningLesson(progress:LearningProgress,lessonId:string,now=new Date().toISOString()):LearningProgress {
 if(!VALID_IDS.has(lessonId))return progress;
 const completed=new Set(progress.completedLessonIds); if(completed.has(lessonId))completed.delete(lessonId);else completed.add(lessonId);
 return {version:1,completedLessonIds:[...completed],updatedAt:now};
}
export function learningTrackProgress(track:LearningTrack,progress:LearningProgress) {
 const done=track.lessons.filter((lesson)=>progress.completedLessonIds.includes(lesson.id)).length;
 return {done,total:track.lessons.length,percent:track.lessons.length?Math.round(done/track.lessons.length*100):0};
}
export function learningOverallProgress(progress:LearningProgress) {
 const total=LEARNING_TRACKS.reduce((sum,track)=>sum+track.lessons.length,0);
 const done=LEARNING_TRACKS.reduce((sum,track)=>sum+learningTrackProgress(track,progress).done,0);
 return {done,total,percent:total?Math.round(done/total*100):0};
}