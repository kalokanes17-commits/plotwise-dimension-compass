import { afterEach, describe, expect, it, vi } from "vitest";
import { REGULATORY_FRAGMENTS } from "@/data/regulatory-fragments";
import { dictionaries } from "@/lib/i18n/dictionary";
import { assembleText, requestClaude } from "./claude.server";

const { stream, retrieve } = vi.hoisted(() => ({ stream: vi.fn(), retrieve: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({ streamMessage: stream, GatewayError: class extends Error {} }));
vi.mock("./corpus.server", () => ({ retrieveCorpus: retrieve }));
afterEach(() => { stream.mockReset(); retrieve.mockReset(); });

describe("Claude native citation boundary", () => {
  it("sends native documents without strict JSON and maps only matching citations", async () => {
    const f = REGULATORY_FRAGMENTS.find((f) => f.norm.clause === "6.2.11");
    if (!f) throw new Error("Missing window clause");
    retrieve.mockResolvedValue([f]);
    stream.mockResolvedValue((async function* () {
      yield { type: "message_start", message: { model: "claude-opus-5-5" } };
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
    retrieve.mockResolvedValue([]);
    stream.mockResolvedValue((async function* () {
      yield { type: "message_start", message: { model: "claude-opus-5-5" } };
      yield { type: "content_block_start", index: 0, content_block: { type: "text", text: "Обязательная площадь 999 м².", citations: [] } };
      yield { type: "message_stop" };
    })());
    const result = await requestClaude([{ id: "q", role: "user", text: "Объясни пункт 6.2.7" }], "ru");
    expect(result.ok && result.reply.intro).toBe(dictionaries.ru.assistant.evidence.noSource);
    expect(result.ok && result.reply.mode).toBe("reference");
  });
  it("answers with conditional recommendations instead of blocking on missing project context", async () => {
    retrieve.mockResolvedValue([]);
    stream.mockResolvedValue((async function* () {
      yield { type: "message_start", message: { model: "claude-opus-5-5" } };
      yield { type: "content_block_start", index: 0, content_block: { type: "text", text: "Проектная рекомендация: разместите рабочую зону возле окна. Уточните назначение помещения.", citations: [] } };
      yield { type: "message_stop" };
    })());
    const result = await requestClaude([{ id: "q", role: "user", text: "Требования к окну?" }], "ru");
    expect(result.ok && result.reply.intro).toContain("Проектная рекомендация");
    expect(retrieve).toHaveBeenCalledOnce();
    expect(stream).toHaveBeenCalledOnce();
  });
  it("reports corpus read failures rather than pretending a search succeeded", async () => {
    retrieve.mockRejectedValue(new Error("CORPUS_FETCH_503"));
    const result = await requestClaude([{ id: "q", role: "user", text: "Как сделать вход доступным?" }], "ru");
    expect(result).toEqual({ ok: false, error: dictionaries.ru.assistant.evidence.corpusUnavailable });
    expect(stream).not.toHaveBeenCalled();
  });
});
describe("Claude floor plan tool", () => {
  const spec = {
    roomLabel: "Спальня для двух человек", buildingLabel: "Квартира в многоквартирном доме", buildingAssumed: true,
    room: { widthMm: 3000, depthMm: 3000, widthFixed: false, depthFixed: false, fromUser: false },
    door: { wall: "bottom", position: "start", fromUser: false }, window: { wall: "top", position: "center", fromUser: false },
    items: [{ kind: "bed-double", count: 1, widthMm: 800, depthMm: 900 }, { kind: "desk", count: 2 }], assumptions: ["Окно принято на стене напротив двери."],
  };
  const toolStream = (json: string) => (async function* () {
      yield { type: "message_start", message: { model: "claude-opus-5-5" } };
    yield { type: "content_block_start", index: 0, content_block: { type: "text", text: "Проектная рекомендация: рабочие места у окна.", citations: [] } };
    yield { type: "content_block_start", index: 1, content_block: { type: "tool_use", id: "t", name: "draw_floor_plan", input: {} } };
    yield { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: json.slice(0, 40) } };
    yield { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: json.slice(40) } };
    yield { type: "message_delta", delta: { stop_reason: "tool_use" } };
    yield { type: "message_stop" };
  })();
  it("builds the sketch on the server from the model's specification with catalog furniture sizes", async () => {
    retrieve.mockResolvedValue([]);
    stream.mockResolvedValue(toolStream(JSON.stringify(spec)));
    const result = await requestClaude([{ id: "q", role: "user", text: "Спланируй спальню для двух человек с двумя рабочими местами и покажи примерный план" }], "ru");
    if (!result.ok) throw new Error("Expected reply");
    const plan = result.reply.plan;
    expect(plan?.items.map((i) => i.kind)).toEqual(["bed-double", "desk", "desk"]);
    expect(plan?.items[0]?.widthMm).toBe(1600);
    expect(plan?.checks).toEqual({ bounds: true, overlaps: true, door: true, access: true });
    expect(result.reply.title).toBe("Спальня для двух человек");
    expect(stream.mock.calls[0]?.[0].tools[0].name).toBe("draw_floor_plan");
  });
  it("sends the previous sketch specification with the computed room size on a follow-up", async () => {
    retrieve.mockResolvedValue([]);
    stream.mockResolvedValue(toolStream(JSON.stringify(spec)));
    const first = await requestClaude([{ id: "q", role: "user", text: "Покажи план спальни" }], "ru");
    if (!first.ok || !first.reply.plan) throw new Error("Expected plan");
    stream.mockResolvedValue(toolStream(JSON.stringify(spec)));
    await requestClaude([{ id: "q", role: "user", text: "Покажи план спальни" }, { id: "a", role: "assistant", reply: first.reply }, { id: "q2", role: "user", text: "перенеси окно" }], "ru");
    const sent = JSON.parse(stream.mock.calls[1]?.[0].messages[1].content);
    expect(sent.plan.currentSpec.room.widthMm).toBe(first.reply.plan.room.widthMm);
    expect(sent.plan.items).toBeUndefined();
  });
  it("shows no sketch when the specification is malformed", async () => {
    retrieve.mockResolvedValue([]);
    stream.mockResolvedValue(toolStream(JSON.stringify({ ...spec, items: [{ kind: "spaceship", count: 1 }] })));
    const result = await requestClaude([{ id: "q", role: "user", text: "Покажи план" }], "ru");
    if (!result.ok) throw new Error("Expected reply");
    expect(result.reply.plan).toBeUndefined();
    expect(result.reply.notices?.[0]?.text).toBe(dictionaries.ru.plan.failed);
  });
});

describe("assembleText", () => {
  it("joins cited and connecting pieces as one sentence and strips Markdown marks", () => {
    expect(assembleText([
      { text: "**Решение**\nПоставьте кровать у глухой стены.\n\nНормы требуют, чтобы ", cited: false },
      { text: "каждое жилое помещение имело окно", cited: true },
      { text: ".", cited: false },
    ])).toBe("Решение\nПоставьте кровать у глухой стены.\n\nНормы требуют, чтобы каждое жилое помещение имело окно.");
  });
  it("drops only the uncited normative paragraph, not the practical advice around it", () => {
    expect(assembleText([{ text: "Стол поставьте у окна.\nШирина прохода должна быть не менее 1,2 м.\nШкаф — у двери.", cited: false }])).toBe("Стол поставьте у окна.\n\nШкаф — у двери.");
  });

  it("does not label a reply as Claude Opus 5.5 when another model answered", async () => {
    retrieve.mockResolvedValue([]);
    stream.mockResolvedValue((async function* () {
      yield { type: "message_start", message: { model: "some-other-model" } };
      yield { type: "content_block_start", index: 0, content_block: { type: "text", text: "Диван удобнее поставить напротив окна.", citations: [] } };
      yield { type: "message_delta", delta: { stop_reason: "end_turn" } };
      yield { type: "message_stop" };
    })());
    const result = await requestClaude([{ id: "q", role: "user", text: "Как поставить диван?" }], "ru");
    if (!result.ok) throw new Error("Expected reply");
    expect(result.reply.provider).toBe("ai");
  });
});
