import { askClaude } from "./claude.functions";
import { AssistantError, classifyRequestError, isProviderResult } from "./errors";
import { isAssistantReply } from "./history";
import type { AssistantProvider } from "./types";

/** One attempt only; the user repeats a failed request manually. */
export const REQUEST_TIMEOUT_MS = 180_000;

export const claudeProvider: AssistantProvider = {
  id: "anthropic-claude", mode: "live",
  async respond({ messages, lang, signal }) {
    const history = messages.filter((m) => m.role !== "error").map((m) => ({ id: m.id, role: m.role, text: m.role === "user" ? m.text : JSON.stringify(m.reply) }));
    const controller = new AbortController();
    let timedOut = false;
    const onAbort = () => controller.abort();
    signal?.addEventListener("abort", onAbort);
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, REQUEST_TIMEOUT_MS);
    let result: unknown;
    try {
      result = await askClaude({ data: { messages: history, lang }, signal: controller.signal });
    } catch (error) {
      const classified = classifyRequestError(error, { timedOut, online: typeof navigator === "undefined" || navigator.onLine });
      // Details stay in the console; the chat shows a message for the kind of failure.
      console.error(`[assistant] request failed: kind=${classified.kind} status=${classified.status ?? "none"}`, error);
      throw classified;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }
    if (!isProviderResult(result)) throw new AssistantError("format");
    if (!result.ok) throw new AssistantError("provider", result.error);
    if (!isAssistantReply(result.reply)) throw new AssistantError("format");
    return result.reply;
  },
};
