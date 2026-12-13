import type { DimensionEntry } from "@/data/dimensions";
import type { Lang } from "@/lib/i18n/dictionary";
import type { ReplyEvidence } from "./types";

/** General caveats that used to be attached to every reply and card; hidden in saved chats too. */
export const isBoilerplate = (text: string): boolean => /импорт не подтверждает|импорт редакция|не заменяют действующие нормы|қолданыстағы нормаларды алмастырмайды/i.test(text);

export function uniqueEvidence(list: ReplyEvidence[]): ReplyEvidence[] {
  const seen = new Set<string>();
  return list.filter((e) => {
    const key = `${e.fragmentId}|${e.quote.trim()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Placeholder clause names from earlier versions ("страница", "бет") are not clauses. */
export function clauseLabel(clause: string, prefix: string): string {
  const value = clause.trim();
  if (!value || /^(страница|бет)$/i.test(value)) return "";
  return /^\d/.test(value) ? `${prefix} ${value}` : value;
}

export interface EvidenceGroup {
  key: string;
  document: string;
  clause: string;
  edition: string;
  items: ReplyEvidence[];
}

/** One compact row per document and clause; the quotes stay available in full. */
export function groupEvidence(list: ReplyEvidence[]): EvidenceGroup[] {
  const groups = new Map<string, EvidenceGroup>();
  for (const e of uniqueEvidence(list)) {
    const clause = clauseLabel(e.clause, "").trim();
    const key = `${e.document}|${clause}`;
    const group = groups.get(key);
    if (group) group.items.push(e);
    else groups.set(key, { key, document: e.document, clause, edition: e.edition, items: [e] });
  }
  return [...groups.values()];
}

export function shortQuote(quote: string, max = 180): string {
  // Skip a running header: start at the first numbered clause the quote contains.
  const clauseStart = quote.search(/(?:^|\n)\s*\d+\.\d+(?:\.\d+)*\*?\s+\S/);
  const text = (clauseStart > 0 ? quote.slice(clauseStart) : quote).replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 30))}…`;
}

/** Library cards are shown only when the reply names both the item and every number of its value. */
export function mentionedEntries(entries: DimensionEntry[], text: string, lang: Lang, max = 4): DimensionEntry[] {
  const haystack = text.toLowerCase().replace(/(\d)\.(\d)/g, "$1,$2");
  const numbers = new Set(haystack.match(/\d+(?:,\d+)?/g) ?? []);
  return entries.filter((entry) => {
    const values = entry.value.match(/\d+(?:,\d+)?/g) ?? [];
    if (!values.length || !values.every((v) => numbers.has(v))) return false;
    const words = entry.name[lang].toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 5);
    return words.some((w) => haystack.includes(w.slice(0, 5)));
  }).slice(0, max);
}
