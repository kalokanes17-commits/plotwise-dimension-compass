import { describe, expect, it } from "vitest";
import { ENTRIES, filterEntries } from "./dimensions";

describe("checked SN RK 3.02-01-2023 clauses", () => {
  it("adds exactly three checked clauses without changing other statuses", () => {
    expect(ENTRIES.filter((e) => e.status === "verified").map((e) => e.norm?.clause)).toEqual(["6.2.4", "6.2.7", "6.2.11"]);
    expect(ENTRIES.find((e) => e.id === "living-area")?.status).toBe("typical");
  });
  it("6.2.4 is a textual zoning requirement, not a dimension", () => {
    const e = ENTRIES.find((e) => e.id === "sn-2023-6-2-4");
    expect(e?.unit).toBe("text");
    expect(e?.value).toBe("");
    expect(e?.norm?.clause).toBe("6.2.4");
  });
  it("6.2.7 sets no fixed numeric area", () => {
    const e = ENTRIES.find((e) => e.id === "sn-2023-6-2-7");
    expect(e?.value).toBe("");
    expect(e?.unit).toBe("text");
    expect(e?.norm?.page.ru).toBe("PDF с. 29, печ. с. 9");
  });
  it("6.2.11 retains the window requirement and page 30", () => {
    const e = ENTRIES.find((e) => e.id === "sn-2023-6-2-11");
    expect(e?.norm?.clause).toBe("6.2.11");
    expect(e?.norm?.page.ru).toBe("PDF с. 30, печ. с. 10");
    expect(e?.value).toBe("");
  });
  it("retains edition, scope 1.1–1.3 and checked date on every verified entry", () => {
    for (const e of ENTRIES.filter((e) => e.status === "verified")) {
      expect(e.norm?.edition.ru).toBe("С изменениями по 26.05.2026");
      expect(e.norm?.checkedAt).toBe("2026-12-06");
      expect(e.norm?.scope.ru).toContain("75 м");
      expect(e.norm?.scope.ru).toContain("п. 1.2");
      expect(e.norm?.scope.ru).toContain("одноквартирным");
      expect(e.norm?.url).toMatch(/^https:\/\/new-shop\.ksm\.kz\/media\/egfntd\/ntdgo\//);
    }
  });
  it("finds clauses by Russian and Kazakh search and verified status", () => {
    expect(filterEntries(ENTRIES, { query: "функциональное", status: "verified" }).map((e) => e.id)).toEqual(["sn-2023-6-2-4"]);
    expect(filterEntries(ENTRIES, { query: "терезе", status: "verified" }).map((e) => e.id)).toEqual(["sn-2023-6-2-11"]);
    expect(filterEntries(ENTRIES, { query: "6.2.7", status: "verified" }).map((e) => e.id)).toEqual(["sn-2023-6-2-7"]);
  });
});