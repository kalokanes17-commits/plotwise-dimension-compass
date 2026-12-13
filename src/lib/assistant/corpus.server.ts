import { CORPUS_INDEX_URL, CORPUS_SHARD_URLS } from "@/data/regulatory-corpus-manifest";
import source from "@/assets/regulatory/collection.pdf.asset.json";
import type { RegulatoryFragment } from "@/data/regulatory-fragments";
import { rankCorpusPages, type CorpusIndex } from "./corpus-search";
import type { ChatMessage } from "./types";
import type { Lang } from "@/lib/i18n/dictionary";

let cachedIndex: CorpusIndex | undefined;
const shards = new Map<number, string[]>();
async function readAsset<T>(url: string, origin: string): Promise<T> {
  if (!url) throw new Error("CORPUS_NOT_READY");
  const response = await fetch(new URL(url, origin));
  if (!response.ok) throw new Error(`CORPUS_FETCH_${response.status}`);
  return response.json();
}
export async function retrieveCorpus(messages: ChatMessage[], lang: Lang, origin: string): Promise<RegulatoryFragment[]> {
  const index = cachedIndex ?? await readAsset<CorpusIndex>(CORPUS_INDEX_URL, origin);
  cachedIndex = index;
  const questions = messages.filter((m) => m.role === "user").map((m) => m.text);
  const selected = rankCorpusPages(index, questions.at(-1) ?? "", questions.slice(-5, -1).join("\n"), lang);
  const ids = new Set(selected);
  for (const id of selected.slice(0, 3)) {
    const page = index.pages[id];
    for (const next of [id - 1, id + 1]) if (page && index.pages[next]?.document === page.document) ids.add(next);
    const scope = index.pages.findIndex((p) => p.document === page?.document && /^(1\.1|1\.2)$/.test(p.section) && p.lang === page?.lang);
    if (scope >= 0) ids.add(scope);
  }
  const needed = [...new Set([...ids].map((id) => Math.floor(id / 100)))];
  await Promise.all(needed.map(async (key) => {
    if (shards.has(key)) return;
    const url = CORPUS_SHARD_URLS[key];
    if (!url) throw new Error("CORPUS_SHARD_MISSING");
    const data = await readAsset<string[]>(url, origin);
    if (shards.size >= 12) { const first = shards.keys().next().value; if (first !== undefined) shards.delete(first); }
    shards.set(key, data);
  }));
  return [...ids].slice(0, 15).flatMap((id) => {
    const meta = index.pages[id];
    const text = shards.get(Math.floor(id / 100))?.[id % 100];
    const doc = meta ? index.documents[meta.document] : undefined;
    if (!meta || !text || !doc || index.report.unreadableOrBlank.includes(meta.page)) return [];
    const label = `${doc.code} — ${doc.title}`;
    const page = { ru: `PDF с. ${meta.page}${meta.printed ? `, печ. с. ${meta.printed}` : ""}`, kz: `PDF ${meta.page}-б.${meta.printed ? `, баспа ${meta.printed}-б.` : ""}` };
    return [{
      id: `collection-page-${meta.page}`, text, pdfPage: meta.page, status: "extracted" as const, country: "KZ" as const,
      norm: {
        document: label, title: { ru: doc.title, kz: doc.title }, edition: { ru: doc.edition, kz: doc.edition },
        clause: meta.section || (lang === "ru" ? "страница" : "бет"), page,
        scope: { ru: "Область применения и актуальность определяются по тексту документа; импорт не подтверждает действительность редакции.", kz: "Қолдану саласы мен өзектілік құжат мәтіні бойынша анықталады; импорт редакцияның қолданысын растамайды." },
        url: `${source.url}#page=${meta.page}`, checkedAt: "",
      },
    }];
  });
}