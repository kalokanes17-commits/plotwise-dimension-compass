import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { dictionaries } from "@/lib/i18n/dictionary";
import { getQuestionLanguage } from "./gemini-context";
import { requestGemini } from "./gemini.server";
import type { ChatMessage } from "./types";

const inputSchema = z.object({
  lang: z.enum(["ru", "kz"]),
  messages: z.array(z.discriminatedUnion("role", [
    z.object({ id: z.string(), role: z.literal("user"), text: z.string().min(1).max(2000) }),
    z.object({ id: z.string(), role: z.literal("assistant"), text: z.string().max(30000) }),
  ])).min(1).max(100),
});

export const askGemini = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data }) => {
    const last = data.messages.at(-1);
    const lang = getQuestionLanguage(last?.text ?? "", data.lang);
    const apiKey = process.env["GEMINI_API_KEY"];
    if (!apiKey) return { ok: false as const, error: dictionaries[lang].assistant.apiErrors.missing };
    // Only user/model text is accepted; reference data is selected on the server.
    const messages: ChatMessage[] = data.messages.map((m) => m.role === "user" ? m : {
      id: m.id, role: "assistant", reply: { mode: "live", lang, title: "", intro: m.text },
    });
    return requestGemini(apiKey, messages, lang, getRequest().signal);
  });