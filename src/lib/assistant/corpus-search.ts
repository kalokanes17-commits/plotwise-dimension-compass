/** Compact lexical index; source page text is fetched only on the server. */
export interface CorpusPageMeta {
  page: number;
  document: number;
  lang: "ru" | "kz";
  printed: string;
  section: string;
  /** Indexed word count, used for length normalisation. */
  len?: number;
}
export interface CorpusDocument {
  code: string;
  title: string;
  edition: string;
  start: number;
  end: number;
}
export interface CorpusIndex {
  pages: CorpusPageMeta[];
  documents: CorpusDocument[];
  /** term -> flat [pageIndex, termFrequency, ...]; clause numbers are stored as "#6.2.7". */
  postings: Record<string, number[]>;
  report: { pages: number; textPages: number; ocrPages: number[]; unreadableOrBlank: number[] };
}

const synonyms = [
  ["доступ", "пандус", "маломоб", "инвалид", "қолжет", "мүгед", "арба", "кіребер"],
  ["лестниц", "ступен", "баспалдақ", "саты", "эвакуац", "эвакуация"],
  ["зонир", "функционал", "аймақ", "квартир", "пәтер"],
  ["спальн", "жатын", "рабоч", "жұмыс", "стол", "үстел", "эргоном"],
  ["пожар", "өрт", "эвакуац", "қауіпсіз"],
  ["окно", "окон", "терез"],
];
const stop = new Set(["какие", "какой", "нужно", "можно", "сделать", "учитывать", "разместить", "подскажи", "объясни", "требования", "проектировании", "қандай", "керек", "қалай", "туралы", "какая", "какое", "каким", "каких", "сказано", "пункте", "пункта", "пункт", "должна", "должен", "должны", "болуы", "тиіс", "қайда", "бойынша", "тармақ", "тармағында", "если", "есть", "когда", "будет", "чтобы", "этого", "үшін"]);
export function corpusTerms(text: string): string[] {
  return [...new Set((text.toLowerCase().replaceAll("ё", "е").match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((word) => word.length >= 4 && !stop.has(word)).map((word) => word.slice(0, 5)))];
}

export function rankCorpusPages(index: CorpusIndex, question: string, history: string, lang: "ru" | "kz"): number[] {
  const weights = new Map<string, number>();
  for (const term of corpusTerms(history)) weights.set(term, 0.25);
  for (const term of corpusTerms(question)) weights.set(term, 3);
  for (const group of synonyms) {
    if (!group.some((word) => question.toLowerCase().includes(word))) continue;
    for (const word of group) for (const term of corpusTerms(word)) if (!weights.has(term)) weights.set(term, 0.65);
  }
  const scores = new Map<number, number>();
  const hits = new Map<number, number>();
  const total = index.pages.length;
  const average = index.pages.reduce((sum, page) => sum + (page.len ?? 300), 0) / Math.max(1, total);
  let questionWeight = 0;
  for (const [term, weight] of weights) {
    if (weight >= 3) questionWeight += 1;
    const found = index.postings[term] ?? [];
    const rarity = Math.log(1 + total / (1 + found.length / 2));
    for (let i = 0; i < found.length; i += 2) {
      const page = found[i]!;
      const tf = found[i + 1] ?? 1;
      const length = (index.pages[page]?.len ?? average) / average;
      const saturation = (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * length));
      scores.set(page, (scores.get(page) ?? 0) + weight * rarity * saturation);
      if (weight >= 3) hits.set(page, (hits.get(page) ?? 0) + 1);
    }
  }
  const exact: string[] = question.match(/\b\d+\.\d+(?:\.\d+)*\b/g) ?? [];
  const clausePages = new Set<number>();
  for (const clause of exact) {
    const found = index.postings[`#${clause}`] ?? [];
    for (let i = 0; i < found.length; i += 2) clausePages.add(found[i]!);
  }
  for (const page of clausePages) if (!scores.has(page)) scores.set(page, 0.01);
  const code = question.match(/\d\.\d{2}[-–]\d{2,3}[-–]\d{4}/)?.[0]?.replaceAll("–", "-");
  return [...scores].map(([id, score]) => {
    const meta = index.pages[id];
    if (!meta) return { id, score: 0 };
    const doc = index.documents[meta.document];
    // Pages covering more of the question's own terms outrank pages repeating a single term.
    const coverage = questionWeight ? 0.35 + 0.65 * ((hits.get(id) ?? 0) / questionWeight) ** 2 : 1;
    const inDocument = Boolean(code && doc?.code.includes(code));
    const clause = clausePages.has(id) || exact.includes(meta.section);
    return { id, score: score * coverage * (meta.lang === lang ? 1.25 : 0.85) + (clause ? (code && !inDocument ? 2 : 14) : 0) + (inDocument ? 30 : 0) + (clause && inDocument ? 40 : 0) };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 6).map((item) => item.id);
}