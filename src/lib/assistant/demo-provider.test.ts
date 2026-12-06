import { describe, expect, it } from "vitest";

import { ENTRIES } from "@/data/dimensions";

import { buildDemoReply } from "./demo-provider";

describe("demo assistant", () => {
  it("is always labeled as demo mode", () => {
    expect(buildDemoReply("Какие стандартные размеры дверей?", "ru").mode).toBe("demo");
  });
  it("computes area from dimensions in the question", () => {
    const reply = buildDemoReply("Площадь комнаты 5 x 4", "ru");
    expect(reply.results?.[0]?.value).toBe("20 м²");
  });
  it("computes volume when three dimensions are given", () => {
    const reply = buildDemoReply("объём 5 x 4 x 2,5", "ru");
    expect(reply.results?.[1]?.value).toBe("50 м³");
  });
  it("answers Kazakh questions from the library", () => {
    const reply = buildDemoReply("Есіктің стандартты өлшемдері қандай?", "kz");
    expect(reply.entries?.every((e) => e.category === "doors-windows")).toBe(true);
    expect(reply.lang).toBe("kz");
  });
  it("does not invent an answer for unknown topics", () => {
    const reply = buildDemoReply("Какая погода завтра?", "ru");
    expect(reply.entries).toBeUndefined();
    expect(reply.clarify?.length).toBeGreaterThan(0);
  });
  it("marks regulatory questions as needing verification", () => {
    const reply = buildDemoReply("Какая норма уклона пандуса?", "ru");
    expect(reply.notices?.some((n) => n.tone === "caution")).toBe(true);
    expect(reply.sources?.every((s) => s.verified === false)).toBe(true);
  });
  it("verified library entries always carry the checked document and clause", () => {
    const entries = ENTRIES.filter((e) => e.status === "verified");
    expect(entries).toHaveLength(3);
    for (const entry of entries) {
      expect(entry.norm?.document).toBe("СН РК 3.02-01-2023");
      expect(entry.norm?.clause).toMatch(/^6\.2\.(4|7|11)$/);
    }
  });
});
