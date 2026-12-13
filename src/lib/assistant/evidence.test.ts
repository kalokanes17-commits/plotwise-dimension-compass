import { describe, expect, it } from "vitest";
import { ENTRIES } from "@/data/dimensions";
import { OFFICIAL_DOCUMENTS, isOfficialUrl, officialLink } from "@/data/official-sources";
import { clauseLabel, groupEvidence, isBoilerplate, mentionedEntries, shortQuote } from "./evidence";
import type { ReplyEvidence } from "./types";

const ev = (over: Partial<ReplyEvidence>): ReplyEvidence => ({ fragmentId: "collection-page-480", statement: "", quote: "Текст", document: "СН РК 3.02-01-2023", clause: "6.2.7", url: "/copy.pdf#page=480", page: "сборник с. 480", edition: "Издание 2026 г.", scope: "", ...over });

describe("official sources", () => {
  it("converts a collection page to the page of the standalone official PDF", () => {
    expect(officialLink("СН РК 3.02-01-2023", 480)?.page).toBe(29);
    expect(officialLink("СН РК 3.02-01-2023", 5939)?.page).toBe(1);
    expect(officialLink("СП РК 3.02-102-2014", 2490)).toEqual({ url: "https://new-shop.ksm.kz/media/egfntd/ntdgo/SP_RK_3.02-102-2014.pdf#page=134", page: 134 });
  });
  it("gives no official link outside a compared copy or for other documents", () => {
    expect(officialLink("СН РК 3.02-01-2023", 489)).toBeUndefined();
    expect(officialLink("СН РК 3.02-01-2023", 2400)).toBeUndefined();
    expect(officialLink("СН РК 3.06-01-2011", 730)).toBeUndefined();
    expect(isOfficialUrl("https://new-shop.ksm.kz/egfntd/ntdgo/kds/")).toBe(false);
    expect(isOfficialUrl(`${OFFICIAL_DOCUMENTS[0]?.url}#page=3`)).toBe(true);
  });
});

describe("evidence presentation", () => {
  it("removes repeated sources and groups quotes by document and clause", () => {
    const groups = groupEvidence([ev({}), ev({}), ev({ quote: "Другой текст" }), ev({ clause: "6.2.11", fragmentId: "collection-page-481" })]);
    expect(groups.map((g) => [g.clause, g.items.length])).toEqual([["6.2.7", 2], ["6.2.11", 1]]);
  });
  it("never prints an empty clause label", () => {
    expect(clauseLabel("бет", "т.")).toBe("");
    expect(clauseLabel("страница", "п.")).toBe("");
    expect(clauseLabel("", "п.")).toBe("");
    expect(clauseLabel("6.2.7", "п.")).toBe("п. 6.2.7");
    expect(clauseLabel("Таблица 3", "п.")).toBe("Таблица 3");
  });
  it("shortens long quotes and recognises the old general caveat", () => {
    expect(shortQuote("слово ".repeat(80)).length).toBeLessThanOrEqual(181);
    expect(shortQuote("СН РК 3.02-01-2023\nЗДАНИЯ ЖИЛЫЕ\n1.1 Настоящие строительные нормы устанавливают требования.")).toBe("1.1 Настоящие строительные нормы устанавливают требования.");
    expect(isBoilerplate("Источники — извлечённые страницы. Импорт не подтверждает актуальность редакций.")).toBe(true);
    expect(isBoilerplate("Рекомендации не заменяют действующие нормы. Нормативные требования проверяйте по официальному документу и применимому пункту.")).toBe(true);
    expect(isBoilerplate("Ұсынымдар қолданыстағы нормаларды алмастырмайды. Нормативтік талаптарды ресми құжат пен қолданылатын тармақ бойынша тексеріңіз.")).toBe(true);
    expect(isBoilerplate("Свободные проходы приняты не менее 600 мм.")).toBe(false);
  });
  it("keeps only library cards the reply actually uses", () => {
    const bed = ENTRIES.find((e) => e.id === "bed-double");
    const desk = ENTRIES.find((e) => e.id === "desk-depth");
    if (!bed || !desk) throw new Error("missing entries");
    const used = mentionedEntries([bed, desk], "Поставьте двуспальную кровать 160×200 см у глухой стены.", "ru");
    expect(used.map((e) => e.id)).toEqual(["bed-double"]);
  });
});
