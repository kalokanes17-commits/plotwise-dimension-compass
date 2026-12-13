/** Compact lexical index; source page text is fetched only on the server. */
export interface CorpusPageMeta {
  page: number;
  document: number;
  lang: "ru" | "kz";
  printed: string;
  section: string;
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
const stop = new Set(["какие", "какой", "нужно", "можно", "сделать", "учитывать", "разместить", "подскажи", "объясни", "требования", "проектировании", "қандай", "керек", "қалай", "туралы"]);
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
  for (const [term, weight] of weights) {
    const found = index.postings[term] ?? [];
    const rarity = Math.log(1 + index.pages.length / (1 + found.length));
    for (const page of found) scores.set(page, (scores.get(page) ?? 0) + weight * rarity);
  }
  const exact: string[] = question.match(/\b\d+\.\d+(?:\.\d+)?\b/g) ?? [];
  const code = question.match(/\d\.\d{2}[-–]\d{2}[-–]\d{4}/)?.[0]?.replaceAll("–", "-");
  return [...scores].map(([id, score]) => {
    const meta = index.pages[id];
    if (!meta) return { id, score: 0 };
    const doc = index.documents[meta.document];
    return { id, score: score * (meta.lang === lang ? 1.25 : 0.85) + (exact.includes(meta.section) ? 12 : 0) + (code && doc?.code.includes(code) ? 30 : 0) };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 6).map((item) => item.id);
}