import { afterEach, describe, expect, it, vi } from "vitest";
import { requestGemini } from "./gemini.server";
import { GEMINI_MODEL, GEMINI_SYSTEM_PROMPT } from "./gemini-context";

afterEach(() => vi.unstubAllGlobals());
describe("Gemini server boundary", () => {
  it("sends history, exact prompt and trusted library statuses without promoting sources", async () => {
    const output = { title: "Размеры спальни", intro: "Рекомендация", lang: "ru", steps: [], considerations: [], clarify: [], entryIds: ["bedroom-double", "made-up"] };
    const fetchMock = vi.fn().mockResolvedValue(new Response(`data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(output) }] }, finishReason: "STOP" }] })}\n\n`));
    vi.stubGlobal("fetch", fetchMock);
    const result = await requestGemini("test-only", [{ id: "1", role: "user", text: "Размеры спальни" }], "ru");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.reply.mode).toBe("live");
      expect(result.reply.entries?.map((entry) => entry.id)).toEqual(["bedroom-double"]);
      expect(result.reply.sources?.[0]?.verified).toBe(false);
    }
    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error("No API call");
    expect(call[0]).toContain(`${GEMINI_MODEL}:streamGenerateContent`);
    const body = JSON.parse(call[1].body);
    expect(body.systemInstruction.parts[0].text).toBe(GEMINI_SYSTEM_PROMPT);
    expect(body.contents.at(-1).role).toBe("user");
    const context = JSON.parse(body.contents.at(-1).parts[1].text);
    expect(context.libraryEntries.find((entry: { id: string }) => entry.id === "bedroom-double").status).toBe("typical");
  });
  it("reports Google overload and does not automatically replay the request", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await requestGemini("test-only", [{ id: "1", role: "user", text: "Размеры спальни" }], "ru");
    expect(result).toEqual({ ok: false, error: "Google Gemini временно перегружен. Ответ не получен; попробуйте отправить вопрос позже." });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("distinguishes a transport failure from a Google overload response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const result = await requestGemini("test-only", [{ id: "1", role: "user", text: "Размеры спальни" }], "ru");
    expect(result).toEqual({ ok: false, error: "Не удалось получить ответ от Gemini. Проверьте соединение и попробуйте позже." });
  });
  it("returns the checked 6.2.11 source from library data, not model-created citations", async () => {
    const output = { title: "Терезе", intro: "Талап", lang: "kz", steps: [], considerations: [], clarify: [], entryIds: ["sn-2023-6-2-11", "invented-clause"] };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(`data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(output) }] }, finishReason: "STOP" }] })}\n\n`)));
    const result = await requestGemini("test-only", [{ id: "1", role: "user", text: "6.2.11 тұрғын бөлмедегі терезе" }], "kz");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("Expected a reply");
    expect(result.reply.entries?.map((e) => e.id)).toEqual(["sn-2023-6-2-11"]);
    expect(result.reply.sources).toEqual([{ document: "СН РК 3.02-01-2023 «Көппәтерлі тұрғын ғимараттар»", clause: "т. 6.2.11", verified: true }]);
  });
});