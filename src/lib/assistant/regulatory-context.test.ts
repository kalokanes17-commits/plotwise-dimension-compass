import { describe, expect, it } from "vitest";
import { REGULATORY_FRAGMENTS, searchRegulatoryFragments } from "@/data/regulatory-fragments";
import { dictionaries } from "@/lib/i18n/dictionary";
import { prepareRegulatoryContext, resolveCitation } from "./regulatory-context";
import { getQuestionLanguage } from "./gemini-context";
import { createStoredChat, readChatHistory, writeChatHistory } from "./history";
import type { ChatMessage } from "./types";

const ask = (text: string): ChatMessage[] => [{ id: "q", role: "user", text }];
const project = "Казахстан, новое многоквартирное здание высотой 30 м. ";

describe("checked regulatory corpus", () => {
  it("retrieves exact verified 6.2.7 without inventing a numeric room area", () => {
    const found = searchRegulatoryFragments("Объясни пункт 6.2.7");
    expect(found.map((f) => f.norm.clause)).toEqual(["6.2.7"]);
    expect(found[0]?.text).toBe("Площадь общей комнаты (гостиной) определяется с учетом расстановки минимального набора мебели и устройства проходов.");
    expect(found[0]?.pdfPage).toBe(29);
    expect(found[0]?.status).toBe("verified");
  });
  it("returns no source for a missing clause instead of falling back to another norm", () => {
    expect(prepareRegulatoryContext(ask(project + "Какая норма пункта 6.2.99?"), "ru").reply?.intro).toBe(dictionaries.ru.assistant.evidence.noSource);
  });
  it("asks country, building, height and project type before project application", () => {
    expect(prepareRegulatoryContext(ask("Какие требования к окну?"), "ru").reply?.clarify).toEqual([
      dictionaries.ru.assistant.evidence.country, dictionaries.ru.assistant.evidence.building, dictionaries.ru.assistant.evidence.height, dictionaries.ru.assistant.evidence.projectType,
    ]);
  });
  it("does not treat a room dimension as building height", () => {
    expect(prepareRegulatoryContext(ask("Казахстан, новое многоквартирное здание, комната 5 м. Норма окна?"), "ru").reply?.clarify).toEqual([dictionaries.ru.assistant.evidence.height]);
  });
  it("never applies the unconnected 2018 edition", () => {
    expect(prepareRegulatoryContext(ask(project + "СН РК 3.02-01-2018 нормы"), "ru").reply?.intro).toBe(dictionaries.ru.assistant.evidence.obsolete);
  });
  it("does not let an earlier obsolete-document question block a new topic", () => {
    expect(prepareRegulatoryContext([{ id: "old", role: "user", text: "СН РК 3.02-01-2018 нормы" }, { id: "new", role: "user", text: "Терезеге қандай талап бар?" }], "kz").reply?.clarify?.[0]).toBe("Жоба қай елде орналасқан?");
  });
  it("rejects buildings over the confirmed 75 metre scope", () => {
    expect(prepareRegulatoryContext(ask("Казахстан, новое многоквартирное здание высотой 76 м, требования к окну"), "ru").reply?.intro).toBe(dictionaries.ru.assistant.evidence.outsideScope);
  });
  it("rejects excluded single-family buildings", () => {
    expect(prepareRegulatoryContext(ask("Казахстан, новый одноквартирный дом высотой 9 м, требования к окну"), "ru").reply?.intro).toBe(dictionaries.ru.assistant.evidence.outsideScope);
  });
  it("does not transfer Kazakhstan norms to Russia", () => {
    expect(prepareRegulatoryContext(ask("Россия, нормы окон"), "ru").reply?.intro).toBe(dictionaries.ru.assistant.evidence.outsideScope);
  });
  it("gently limits unrelated subjects without a model call", () => {
    expect(prepareRegulatoryContext(ask("Напиши рецепт пирога"), "ru").reply?.intro).toBe(dictionaries.ru.assistant.evidence.topicOnly);
  });
  it("retrieves Kazakh terms and retains Kazakh clarifications", () => {
    expect(searchRegulatoryFragments("Терезе туралы").map((f) => f.norm.clause)).toEqual(["6.2.11"]);
    expect(getQuestionLanguage("Терезеге қандай талап бар?", "ru")).toBe("kz");
    expect(prepareRegulatoryContext(ask("Терезеге қандай талап бар?"), "kz").reply?.clarify?.[0]).toBe("Жоба қай елде орналасқан?");
  });
  it("resolves exact quotation and trusted URL, rejecting changed quote or index", () => {
    const f = REGULATORY_FRAGMENTS.find((f) => f.norm.clause === "6.2.11");
    if (!f) throw new Error("Missing checked window clause");
    const citation = { type: "char_location", document_index: 0, start_char_index: 0, end_char_index: f.text.length, cited_text: f.text };
    expect(resolveCitation(citation, "Объяснение", [f], "ru")?.quote).toBe(f.text);
    expect(resolveCitation(citation, "Объяснение", [f], "ru")?.url).toBe(f.norm.url);
    expect(resolveCitation({ ...citation, cited_text: "Выдуманная норма" }, "", [f], "ru")).toBeUndefined();
    expect(resolveCitation({ ...citation, document_index: 1 }, "", [f], "ru")).toBeUndefined();
  });
  it("preserves old unverified replies without adding evidence or upgrading status", () => {
    let raw = "";
    const storage = { getItem: () => raw, setItem: (_key: string, value: string) => { raw = value; } };
    const chat = createStoredChat("old", "Старый чат");
    chat.messages = [{ id: "a", role: "assistant", reply: { mode: "demo", lang: "ru", title: "Старый ответ", sources: [{ document: "Не проверено", verified: false }] } }];
    writeChatHistory(storage, [chat]);
    expect(readChatHistory(storage).chats[0]?.messages).toEqual(chat.messages);
  });
  it("resolves imported page quotations without upgrading the fragment to verified", () => {
    const base = REGULATORY_FRAGMENTS[0];
    if (!base) throw new Error("Missing fixture");
    const text = "4.2.1 Вход оборудуется пандусом.\nПримечание: учитывается область применения.";
    const fragment = { ...base, id: "collection-page-200", status: "extracted" as const, text, pdfPage: 200, norm: { ...base.norm, url: "/__l5e/assets-v1/source/collection.pdf#page=200", page: { ru: "PDF с. 200", kz: "PDF 200-б." } } };
    const quote = "Вход оборудуется пандусом.";
    const start = text.indexOf(quote);
    const result = resolveCitation({ type: "char_location", document_index: 0, start_char_index: start, end_char_index: start + quote.length, cited_text: quote }, "", [fragment], "ru");
    expect(result?.clause).toBe("4.2.1");
    expect(result?.url).toContain("#page=200");
    expect(fragment.status).toBe("extracted");
  });
  it("names the clause a quotation itself opens with, not the heading before it", () => {
    const base = REGULATORY_FRAGMENTS[0];
    if (!base) throw new Error("Missing fixture");
    const text = "4.2.2.14 Ширина пандуса принимается по расчёту.\n4.2.2.15 Уклон пандусов следует принимать не более 1:6.";
    const fragment = { ...base, id: "collection-page-201", status: "extracted" as const, text };
    const quote = "4.2.2.15 Уклон пандусов следует принимать не более 1:6.";
    const start = text.indexOf(quote);
    const result = resolveCitation({ type: "char_location", document_index: 0, start_char_index: start, end_char_index: start + quote.length, cited_text: quote }, "", [fragment], "ru");
    expect(result?.clause).toBe("4.2.2.15");
  });
});