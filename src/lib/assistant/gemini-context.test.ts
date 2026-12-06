import { describe, expect, it } from "vitest";
import { GEMINI_SYSTEM_PROMPT, getQuestionLanguage, selectLibraryEntries } from "./gemini-context";

describe("Gemini context safety", () => {
  it("uses Kazakh question language even with Russian interface", () => {
    expect(getQuestionLanguage("Жатын бөлменің өлшемдері қандай?", "ru")).toBe("kz");
  });
  it("uses Russian question language even with Kazakh interface", () => {
    expect(getQuestionLanguage("Какие размеры спальни?", "kz")).toBe("ru");
  });
  it("retrieves furniture context for the requested Kazakh zoning question", () => {
    const entries = selectLibraryEntries([{ id: "1", role: "user", text: "Бөлмені жұмыс және демалыс аймақтарына қалай бөлуге болады?" }]);
    expect(entries.some((entry) => entry.id === "desk-depth")).toBe(true);
    expect(entries.some((entry) => entry.id === "wc-front")).toBe(false);
  });
  it("retains library values, source and unverified status", () => {
    const entries = selectLibraryEntries([{ id: "1", role: "user", text: "Размеры спальни" }]);
    const bedroom = entries.find((entry) => entry.id === "bedroom-double");
    expect(bedroom?.value).toBe("12–16");
    expect(bedroom?.status).toBe("typical");
    expect(bedroom?.source?.ru).toBe("Типовая практика проектирования (справочные пособия)");
  });
  it("retains context for a follow-up without repeating room name", () => {
    expect(selectLibraryEntries([{ id: "1", role: "user", text: "Размеры спальни" }, { id: "2", role: "user", text: "А для двоих?" }]).some((entry) => entry.id === "bedroom-double")).toBe(true);
  });
});
describe("verified SN RK clauses", () => {
  it("passes verified clause 6.2.11 for a window requirement question", () => {
    const entry = selectLibraryEntries([{ id: "1", role: "user", text: "Жатын бөлмеде терезе қандай болуы керек?" }]).find((e) => e.id === "sn-2023-6-2-11");
    expect(entry?.status).toBe("verified");
    expect(entry?.norm?.clause).toBe("6.2.11");
  });
  it("names verified clauses in the prompt instead of claiming none exist", () => {
    expect(GEMINI_SYSTEM_PROMPT).toContain("СН РК 3.02-01-2023 п. 6.2.7");
    expect(GEMINI_SYSTEM_PROMPT).not.toContain("нет подтверждённых пунктов");
  });
});
