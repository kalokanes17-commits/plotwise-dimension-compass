import { askGemini } from "./gemini.functions";
import type { AssistantProvider } from "./types";

export const liveProvider: AssistantProvider = {
  id: "google-gemini", mode: "live",
  async respond({ messages, lang, signal }) {
    const history = messages.filter((m) => m.role !== "error").map((m) => ({
      id: m.id, role: m.role,
      text: m.role === "user" ? m.text : JSON.stringify(m.reply),
    }));
    const result = await askGemini({ data: { messages: history, lang }, ...(signal ? { signal } : {}) });
    if (!result.ok) throw new Error(result.error);
    return result.reply;
  },
};