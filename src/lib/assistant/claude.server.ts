import { GatewayError, streamMessage, type RequestFor } from "@lovable.dev/ai-gateway";
import { dictionaries, type Lang } from "@/lib/i18n/dictionary";
import { ENTRIES } from "@/data/dimensions";
import { selectLibraryEntries } from "./gemini-context";
import { CLAUDE_MODEL, CLAUDE_SYSTEM_PROMPT, prepareRegulatoryContext, referenceReply, resolveCitation, type NativeCitation } from "./regulatory-context";
import type { AssistantReply, ChatMessage } from "./types";

export async function requestClaude(messages: ChatMessage[], lang: Lang, signal?: AbortSignal): Promise<{ ok: true; reply: AssistantReply } | { ok: false; error: string }> {
  const t = dictionaries[lang].assistant.evidence;
  const context = prepareRegulatoryContext(messages, lang);
  if (context.reply) return { ok: true, reply: context.reply };
  const recommendations = selectLibraryEntries(messages).filter((entry) => entry.status === "typical" || entry.status === "illustrative");
  const history: RequestFor<"messages">["messages"] = messages.filter((m) => m.role !== "error").map((m) => ({
    role: m.role === "user" ? "user" : "assistant",
    content: m.role === "user" ? m.text : JSON.stringify(m.reply),
  }));
  const last = history.at(-1);
  if (!last || last.role !== "user") return { ok: false, error: t.invalid };
  const question = typeof last.content === "string" ? last.content : "";
  last.content = [
    ...context.fragments.map((fragment) => ({ type: "document" as const, title: `${fragment.norm.document}, ${fragment.norm.clause}`, context: JSON.stringify({ status: fragment.status, edition: fragment.norm.edition, scope: fragment.norm.scope, pdfPage: fragment.pdfPage }), source: { type: "text" as const, media_type: "text/plain" as const, data: fragment.text }, citations: { enabled: true } })),
    { type: "text", text: JSON.stringify({ question, fallbackLanguage: lang, libraryRecommendations: recommendations }) },
  ];
  try {
    const stream = await streamMessage({ model: CLAUDE_MODEL, max_tokens: 8192, system: CLAUDE_SYSTEM_PROMPT, messages: history }, { maxRetries: 0, ...(signal ? { signal } : {}) });
    const blocks = new Map<number, { text: string; citations: NativeCitation[] }>();
    let stopped = false;
    let reason: string | null = null;
    for await (const event of stream) {
      if (event.type === "content_block_start" && event.content_block.type === "text") {
        blocks.set(event.index, { text: event.content_block.text, citations: event.content_block.citations ?? [] });
      }
      if (event.type === "content_block_delta") {
        const block = blocks.get(event.index);
        if (block && event.delta.type === "text_delta") block.text += event.delta.text;
        if (block && event.delta.type === "citations_delta") block.citations.push(event.delta.citation);
      }
      if (event.type === "message_delta") reason = event.delta.stop_reason ?? null;
      if (event.type === "message_stop") stopped = true;
    }
    if (!stopped || reason === "max_tokens") return { ok: false, error: t.unavailable };
    if (reason === "refusal") return { ok: false, error: t.refused };
    const content = [...blocks.values()];
    const text = content.map((block) => block.text).join("\n").trim();
    if (!text) return { ok: false, error: t.unavailable };
    const evidence = content.flatMap((block) => block.citations.flatMap((citation) => {
      const resolved = resolveCitation(citation, block.text.trim(), context.fragments, lang);
      return resolved ? [resolved] : [];
    }));
    if (context.regulatory && !evidence.length) return { ok: true, reply: referenceReply(lang, t.noSource) };
    const ids = new Set(evidence.map((e) => e.fragmentId));
    const reply: AssistantReply = {
      mode: "live", provider: "anthropic-claude", lang, title: context.regulatory ? t.title : dictionaries[lang].assistant.title,
      intro: text,
      evidence,
      entries: context.regulatory ? ENTRIES.filter((e) => ids.has(e.id)) : recommendations,
      sources: [...new Map(evidence.map((e) => [e.fragmentId, { document: e.document, clause: e.clause, verified: true }])).values()],
      notices: [{ tone: "caution", text: context.regulatory ? `${t.grounded} ${t.limit}` : t.limit }], links: ["library", "calculator"],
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