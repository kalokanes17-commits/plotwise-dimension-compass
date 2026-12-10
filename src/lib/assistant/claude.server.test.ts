import { afterEach, describe, expect, it, vi } from "vitest";
import { REGULATORY_FRAGMENTS } from "@/data/regulatory-fragments";
import { dictionaries } from "@/lib/i18n/dictionary";
import { requestClaude } from "./claude.server";

const { stream } = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({ streamMessage: stream, GatewayError: class extends Error {} }));
afterEach(() => stream.mockReset());

describe("Claude native citation boundary", () => {
  it("sends native documents without strict JSON and maps only matching citations", async () => {
    const f = REGULATORY_FRAGMENTS.find((f) => f.norm.clause === "6.2.11");
    if (!f) throw new Error("Missing window clause");
    stream.mockResolvedValue((async function* () {
      yield { type: "content_block_start", index: 0, content_block: { type: "text", text: "Әр тұрғын бөлмеде терезе болуы керек.", citations: [] } };
      yield { type: "content_block_delta", index: 0, delta: { type: "citations_delta", citation: { type: "char_location", document_index: 0, start_char_index: 0, end_char_index: f.text.length, cited_text: f.text } } };
      yield { type: "content_block_start", index: 1, content_block: { type: "text", text: "Бұл тармақ терезенің ең аз ауданын белгілемейді.", citations: [] } };
      yield { type: "message_delta", delta: { stop_reason: "end_turn" } };
      yield { type: "message_stop" };
    })());
    const result = await requestClaude([{ id: "q", role: "user", text: "6.2.11 тармағы қандай талап қояды?" }], "kz");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("Expected reply");
    expect(result.reply.provider).toBe("anthropic-claude");
    expect(result.reply.lang).toBe("kz");
    expect(result.reply.intro).toContain("Бұл тармақ терезенің ең аз ауданын белгілемейді.");
    expect(result.reply.evidence?.[0]?.quote).toBe(f.text);
    expect(result.reply.evidence?.[0]?.clause).toBe("6.2.11");
    const payload = stream.mock.calls[0]?.[0];
    expect(payload.model).toBe("anthropic/claude-opus-5-5");
    expect(payload.output_config).toBeUndefined();
    expect(payload.messages[0].content[0].citations).toEqual({ enabled: true });
  });
  it("withholds uncited normative model text rather than accepting invented requirements", async () => {
    stream.mockResolvedValue((async function* () {
      yield { type: "content_block_start", index: 0, content_block: { type: "text", text: "Обязательная площадь 999 м².", citations: [] } };
      yield { type: "message_stop" };
    })());
    const result = await requestClaude([{ id: "q", role: "user", text: "Объясни пункт 6.2.7" }], "ru");
    expect(result.ok && result.reply.intro).toBe(dictionaries.ru.assistant.evidence.noSource);
    expect(result.ok && result.reply.mode).toBe("reference");
  });
  it("does not call a model for insufficient project context", async () => {
    const result = await requestClaude([{ id: "q", role: "user", text: "Требования к окну?" }], "ru");
    expect(result.ok && result.reply.clarify).toHaveLength(4);
    expect(stream).not.toHaveBeenCalled();
  });
});