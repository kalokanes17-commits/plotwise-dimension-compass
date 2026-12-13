import { describe, expect, it } from "vitest";
import { rankCorpusPages, type CorpusIndex } from "./corpus-search";
const index: CorpusIndex = {
  documents: [{ code: "СП РК 3.06-101-2012", title: "Доступность", edition: "2012", start: 1, end: 2 }],
  pages: [
    { page: 1, document: 0, lang: "ru", printed: "1", section: "4.1" },
    { page: 2, document: 0, lang: "kz", printed: "2", section: "4.2" },
  ],
  postings: {},
  report: { pages: 2, textPages: 2, ocrPages: [], unreadableOrBlank: [] },
};
describe("full collection lexical retrieval", () => {
  it("finds accessibility provisions without asking a document number", () => {
    const data = { ...index, postings: { панду: [0, 1] } };
    expect(rankCorpusPages(data, "Как сделать вход доступным?", "", "ru")).toEqual([0]);
  });
  it("expands Kazakh accessibility terms to Russian source text", () => {
    const data = { ...index, postings: { панду: [0, 1] } };
    expect(rankCorpusPages(data, "Кіреберісті қолжетімді қалай жасауға болады?", "", "kz")).toEqual([0]);
  });
  it("retains the selected conversation context for follow-up", () => {
    const data = { ...index, postings: { рабоч: [1, 1] } };
    expect(rankCorpusPages(data, "Размер комнаты 4 на 5", "два рабочих места", "ru")).toEqual([1]);
  });
  it("puts the page holding the asked clause of the named document first", () => {
    const data = { ...index, postings: { панду: [0, 5], "#4.2.3": [1, 1] } };
    expect(rankCorpusPages(data, "Что сказано про пандус в пункте 4.2.3 СП РК 3.06-101-2012?", "", "ru")[0]).toBe(1);
  });
  it("prefers a page covering several question terms over one repeating a single term", () => {
    const data = { ...index, postings: { панду: [0, 9, 1, 1], ширин: [1, 1], уклон: [1, 1] } };
    expect(rankCorpusPages(data, "Ширина и уклон пандуса", "", "ru")[0]).toBe(1);
  });
});