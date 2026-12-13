import { GatewayError, streamMessage, type RequestFor } from "@lovable.dev/ai-gateway";
import { dictionaries, type Lang } from "@/lib/i18n/dictionary";
import { selectLibraryEntries } from "./gemini-context";
import { CLAUDE_MODEL, CLAUDE_SYSTEM_PROMPT, isRegulatoryQuestion, referenceReply, resolveCitation, type NativeCitation } from "./regulatory-context";
import { retrieveCorpus } from "./corpus.server";
import { mentionedEntries, uniqueEvidence } from "./evidence";
import { buildFloorPlan } from "@/lib/plan/layout";
import { PLAN_TOOL, PLAN_TOOL_NAME, parsePlanToolInput, replyForModel } from "./plan-tool";
import type { AssistantReply, ChatMessage } from "./types";

const NORMATIVE = /обязател|должн|не\s+менее|не\s+более|требован|міндет|кем\s+емес|тиіс|талап/iu;

/**
 * Text blocks are consecutive pieces of one answer, so they are joined as written.
 * An uncited paragraph with a normative claim is dropped unless it runs directly into a cited block.
 */
export function assembleText(blocks: { text: string; cited: boolean }[]): string {
  return blocks.map((block, i) => {
    if (block.cited) return block.text;
    const parts = block.text.split(/(\n+)/);
    return parts.map((part, k) => {
      if (!part.trim() || !NORMATIVE.test(part)) return part;
      const leadsIn = k === parts.length - 1 && blocks[i + 1]?.cited === true;
      const leadsOut = k === 0 && blocks[i - 1]?.cited === true;
      return leadsIn || leadsOut ? part : "";
    }).join("");
  }).join("").replace(/\*\*|^#{1,6}\s+/gm, "").replace(/\n{3,}/g, "\n\n").trim();
}

export async function requestClaude(messages: ChatMessage[], lang: Lang, signal?: AbortSignal, origin = "http://localhost:8080"): Promise<{ ok: true; reply: AssistantReply } | { ok: false; error: string }> {
  const t = dictionaries[lang].assistant.evidence;
  let fragments;
  try {
    fragments = await retrieveCorpus(messages, lang, origin);
  } catch {
    return { ok: false, error: t.corpusUnavailable };
  }
  const latestMessage = messages.at(-1);
  const context = { fragments, regulatory: isRegulatoryQuestion(latestMessage?.role === "user" ? latestMessage.text : "") };
  const recommendations = selectLibraryEntries(messages).filter((entry) => entry.status === "typical" || entry.status === "illustrative");
  const history: RequestFor<"messages">["messages"] = messages.filter((m) => m.role !== "error").map((m) => ({
    role: m.role === "user" ? "user" : "assistant",
    content: m.role === "user" ? m.text : replyForModel(m.reply),
  }));
  const last = history.at(-1);
  if (!last || last.role !== "user") return { ok: false, error: t.invalid };
  const question = typeof last.content === "string" ? last.content : "";
  last.content = [
    ...context.fragments.map((fragment) => ({ type: "document" as const, title: [fragment.norm.document, fragment.norm.clause].filter(Boolean).join(", "), context: JSON.stringify({ status: fragment.status, edition: fragment.norm.edition, ...(fragment.norm.scope.ru ? { scope: fragment.norm.scope } : {}), pdfPage: fragment.pdfPage }), source: { type: "text" as const, media_type: "text/plain" as const, data: fragment.text }, citations: { enabled: true } })),
    { type: "text", text: JSON.stringify({ question, fallbackLanguage: lang, libraryRecommendations: recommendations }) },
  ];
  try {
    const stream = await streamMessage({ model: CLAUDE_MODEL, max_tokens: 8192, system: CLAUDE_SYSTEM_PROMPT, messages: history, tools: [PLAN_TOOL], tool_choice: { type: "auto", disable_parallel_tool_use: true } }, { maxRetries: 0, ...(signal ? { signal } : {}) });
    const blocks = new Map<number, { text: string; citations: NativeCitation[] }>();
    const toolInputs = new Map<number, string>();
    let stopped = false;
    let reason: string | null = null;
    let answeredBy = "";
    for await (const event of stream) {
      if (event.type === "message_start") answeredBy = event.message.model;
      if (event.type === "content_block_start" && event.content_block.type === "text") {
        blocks.set(event.index, { text: event.content_block.text, citations: event.content_block.citations ?? [] });
      }
      if (event.type === "content_block_start" && event.content_block.type === "tool_use" && event.content_block.name === PLAN_TOOL_NAME) {
        toolInputs.set(event.index, "");
      }
      if (event.type === "content_block_delta" && event.delta.type === "input_json_delta" && toolInputs.has(event.index)) {
        toolInputs.set(event.index, (toolInputs.get(event.index) ?? "") + event.delta.partial_json);
      }
      if (event.type === "content_block_delta") {
        const block = blocks.get(event.index);
        if (block && event.delta.type === "text_delta") block.text += event.delta.text;
        if (block && event.delta.type === "citations_delta") block.citations.push(event.delta.citation);
      }
      if (event.type === "message_delta") reason = event.delta.stop_reason ?? null;
      if (event.type === "message_stop") stopped = true;
    }
    // Connection details stay in the server log; the chat shows no connection banner.
    console.info(`[assistant] requested=${CLAUDE_MODEL} answered=${answeredBy || "unknown"} stop=${reason ?? "none"}`);
    if (!stopped || reason === "max_tokens") return { ok: false, error: t.unavailable };
    if (reason === "refusal") return { ok: false, error: t.refused };
    const content = [...blocks.values()];
    const text = content.map((block) => block.text).join("\n").trim();
    // The sketch geometry is computed here; the model only supplies the specification.
    const toolInput = [...toolInputs.values()].at(-1);
    const spec = toolInput === undefined ? undefined : parsePlanToolInput(toolInput || "{}");
    const plan = spec ? buildFloorPlan(spec) : undefined;
    const p = dictionaries[lang].plan;
    if (!text && !plan) return { ok: false, error: toolInput === undefined ? t.unavailable : p.failed };
    const evidence = uniqueEvidence(content.flatMap((block) => block.citations.flatMap((citation) => {
      const resolved = resolveCitation(citation, "", context.fragments, lang);
      return resolved ? [resolved] : [];
    })));
    const safeText = assembleText(content.map((block) => ({ text: block.text, cited: block.citations.some((citation) => resolveCitation(citation, "", context.fragments, lang)) })));
    if (!safeText && !plan) return { ok: true, reply: referenceReply(lang, t.noSource) };
    const reply: AssistantReply = {
      // The reply is labeled Claude Opus 5.5 only when that model reported itself as the one answering.
      mode: "live", provider: answeredBy.includes("claude-opus-5-5") ? "anthropic-claude" : "ai", lang, title: plan?.spec.roomLabel || (context.regulatory ? t.title : dictionaries[lang].assistant.title),
      intro: safeText || p.introFallback,
      ...(plan ? { plan } : {}),
      evidence,
      // Only library values the reply actually names; the sources are the evidence rows themselves.
      entries: mentionedEntries(recommendations, safeText, lang),
      ...(toolInput !== undefined && !plan ? { notices: [{ tone: "caution" as const, text: p.failed }] } : {}),
      links: ["library", "calculator"],
    };
    return { ok: true, reply };
  } catch (error) {
    if (signal?.aborted) return { ok: false, error: dictionaries[lang].assistant.apiErrors.cancelled };
    if (error instanceof GatewayError) {
      const status = error.httpStatus;
      const message = status === 402 ? t.credit : status === 401 || status === 403 ? t.access : status === 429 ? t.rate : status === 400 || status === 404 ? t.invalid : t.unavailable;
      return { ok: false, error: `${message} (${error.code}${status ? `, HTTP ${status}` : ""})` };
    }
    return { ok: false, error: t.unavailable };
  }
}