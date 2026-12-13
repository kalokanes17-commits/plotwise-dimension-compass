import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { getQuestionLanguage } from "./gemini-context";
import type { ChatMessage } from "./types";

const schema = z.object({
  lang: z.enum(["ru", "kz"]),
  messages: z.array(z.discriminatedUnion("role", [
    z.object({ id: z.string().max(100), role: z.literal("user"), text: z.string().min(1).max(2000) }),
    z.object({ id: z.string().max(100), role: z.literal("assistant"), text: z.string().max(60000) }),
  ])).min(1).max(100),
});

export const askClaude = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => schema.parse(input))
  .handler(async ({ data }) => {
    const lang = getQuestionLanguage(data.messages.at(-1)?.text ?? "", data.lang);
    const messages: ChatMessage[] = data.messages.map((m) => m.role === "user" ? m : { id: m.id, role: "assistant", reply: { mode: "live", lang, title: "", intro: m.text } });
    const { requestClaude } = await import("./claude.server");
    const request = getRequest();
    return requestClaude(messages, lang, request.signal, new URL(request.url).origin);
  });