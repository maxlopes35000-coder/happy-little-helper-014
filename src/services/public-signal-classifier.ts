const TOPICS: Array<{ label: string; terms: string[] }> = [
  { label: "Educação e carreira", terms: ["concurso", "edital", "vestibular", "escola", "material escolar", "aula", "curso", "estudo", "idioma", "ingles", "salario", "aposentadoria", "carreira", "curriculo", "emprego", "trabalho", "professor"] },
  { label: "Tecnologia e produtividade", terms: ["inteligencia artificial", "chatgpt", "automacao", "software", "aplicativo", "planilha", "celular", "notebook", "galaxy", "iphone", "tecnologia"] },
  { label: "Casa e rotina", terms: ["casa", "limpeza", "cozinha", "receita", "decoracao", "organizacao", "organizar", "jardinagem", "reforma", "moveis"] },
  { label: "Beleza e estilo", terms: ["beleza", "cabelo", "maquiagem", "pele", "unha", "moda", "roupa", "perfume"] },
  { label: "Pets", terms: ["pet", "cachorro", "cachorros", "gato", "gatos", "racao", "veterinario"] },
  { label: "Viagem e lazer", terms: ["ferias", "viagem", "roteiro", "hotel", "passagem", "turismo", "camping"] },
  { label: "Esporte e atividade", terms: ["academia", "treino", "corrida", "ciclismo", "yoga", "pilates", ] },
];

const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Conservative thematic classifier for public-interest signals; does not imply purchase intent. */
export function classifyPublicSignal(term: string): string | null {
  const normalized = fold(term);
  if (!normalized || normalized.length < 3) return null;
  if (/(\\bnoticia\\b|\\bmorreu?\\b|\\bresultado\\b|\\bao vivo\\b|\\bhoje\\b|\\blista de clubes\\b|\\bfutebolista\\b|\\bsalario minimo\\b|\\breceita federal\\b|\\bvai ser taxado\\b)/.test(normalized)) return null;
  if (["pix", "receita", "ferias", "futebol", "curso", "casa", "beleza", "moda", "pet"].includes(normalized)) return null;
  return TOPICS.find((topic) => topic.terms.some((word) => normalized.includes(fold(word))))?.label ?? null;
}
