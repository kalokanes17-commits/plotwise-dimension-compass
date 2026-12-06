import { z } from "zod";
import { dictionaries, type Lang } from "@/lib/i18n/dictionary";
import { GEMINI_MODEL, GEMINI_SYSTEM_PROMPT, selectLibraryEntries } from "./gemini-context";
import type { AssistantReply, ChatMessage } from "./types";

const replySchema = z.object({
  title: z.string().min(1), intro: z.string(), lang: z.enum(["ru", "kz"]),
  steps: z.array(z.string()), considerations: z.array(z.string()),
  clarify: z.array(z.string()), entryIds: z.array(z.string()),
});

export type GeminiResult = { ok: true; reply: AssistantReply } | { ok: false; error: string };

export async function requestGemini(apiKey: string, messages: ChatMessage[], lang: Lang, signal?: AbortSignal): Promise<GeminiResult> {
  const t = dictionaries[lang].assistant;
  const entries = selectLibraryEntries(messages);
  const contents = messages.filter((m) => m.role !== "error").map((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.role === "user" ? m.text : JSON.stringify(m.reply) }],
  }));
  const last = contents.at(-1);
  if (!last || last.role !== "user") return { ok: false, error: t.apiErrors.invalid };
  last.parts.push({ text: JSON.stringify({ fallbackLanguage: lang, libraryEntries: entries }) });
  const timeout = AbortSignal.timeout(90_000);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:streamGenerateContent?alt=sse`, {
      method: "POST", headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      signal: requestSignal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: GEMINI_SYSTEM_PROMPT }] }, contents,
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: {
          type: "object", properties: {
            title: { type: "string" }, intro: { type: "string" }, lang: { type: "string", enum: ["ru", "kz"] },
            steps: { type: "array", items: { type: "string" } },
            considerations: { type: "array", items: { type: "string" } },
            clarify: { type: "array", items: { type: "string" } },
            entryIds: { type: "array", items: { type: "string" } },
          }, required: ["title", "intro", "lang", "steps", "considerations", "clarify", "entryIds"], additionalProperties: false,
        } },
      }),
    });
    if (!response.ok) {
      const error = response.status === 429 ? t.apiErrors.rate : response.status === 401 || response.status === 403 ? t.apiErrors.access : response.status === 404 ? t.apiErrors.model : response.status === 503 ? t.apiErrors.overloaded : response.status >= 500 ? t.apiErrors.unavailable : t.apiErrors.invalid;
      return { ok: false, error };
    }
    if (!response.body) return { ok: false, error: t.apiErrors.empty };
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "", text = "", refused = false;
    const consume = (line: string) => {
      if (!line.startsWith("data:")) return;
      const chunk = JSON.parse(line.slice(5).trim()) as { promptFeedback?: { blockReason?: string }; candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
      if (chunk.promptFeedback?.blockReason) refused = true;
      for (const candidate of chunk.candidates ?? []) {
        if (candidate.finishReason && !["STOP", "MAX_TOKENS"].includes(candidate.finishReason)) refused = true;
        for (const part of candidate.content?.parts ?? []) if (part.text && !part.thought) text += part.text;
      }
    };
    while (true) {
      const chunk = await reader.read();
      buffer += decoder.decode(chunk.value, { stream: !chunk.done });
      const lines = buffer.split("\n"); buffer = lines.pop() ?? "";
      for (const line of lines) consume(line.trim());
      if (chunk.done) { if (buffer.trim()) consume(buffer.trim()); break; }
    }
    if (refused) return { ok: false, error: t.apiErrors.refused };
    if (!text.trim()) return { ok: false, error: t.apiErrors.empty };
    const output = replySchema.parse(JSON.parse(text));
    const used = entries.filter((entry) => output.entryIds.includes(entry.id));
    const reply: AssistantReply = {
      mode: "live", lang: output.lang, title: output.title, intro: output.intro,
      steps: output.steps, considerations: output.considerations, clarify: output.clarify,
      entries: used,
      sources: [
        ...used.flatMap((entry) => {
          const norm = entry.norm;
          if (entry.status !== "verified" || !norm) return [];
          return [{ document: `${norm.document} «${norm.title[output.lang]}»`, clause: `${dictionaries[output.lang].norm.clause} ${norm.clause}`, verified: true }];
        }),
        ...[...new Set(used.filter((entry) => !(entry.status === "verified" && entry.norm)).map((entry) => entry.source?.[output.lang]).filter((source): source is string => Boolean(source)))].map((document) => ({ document, verified: false })),
      ],
      notices: [{ tone: "caution", text: dictionaries[output.lang].assistant.liveNotice }], links: ["library", "calculator"],
    };
    return { ok: true, reply };
  } catch {
    return { ok: false, error: signal?.aborted ? t.apiErrors.cancelled : timeout.aborted ? t.apiErrors.timeout : t.apiErrors.unavailable };
  }
}