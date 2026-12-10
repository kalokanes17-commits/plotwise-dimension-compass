import { describe, expect, it } from "vitest";

import { ENTRIES } from "@/data/dimensions";
import type { AssistantReply, ChatMessage } from "./types";
import {
  CHAT_HISTORY_STORAGE_KEY,
  createStoredChat,
  readChatHistory,
  titleFromFirstQuestion,
  updateChatMessages,
  writeChatHistory,
  type StoredChat,
} from "./history";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

const firstEntry = ENTRIES[0];
if (!firstEntry) throw new Error("Expected reference entries for history tests");

const structuredReply: AssistantReply = {
  mode: "live",
  lang: "kz",
  title: "Жатын бөлмені жоспарлау",
  intro: "Жиһаз және өту жолдары ескеріледі.",
  results: [{ label: "Аудан", value: "20 м²", formula: "5 × 4" }],
  steps: ["Өлшемдерді бір бірлікке келтіріңіз."],
  considerations: ["Жиһаз орналасуын тексеріңіз."],
  clarify: ["Қандай жиһаз қажет?"],
  entries: [firstEntry],
  sources: [{ document: "СН РК 3.02-01-2023", clause: "6.2.4", verified: true }],
  notices: [{ tone: "caution", text: "Қолдану саласын тексеріңіз." }],
  links: ["library", "calculator"],
  libraryCategory: "living",
};

describe("local chat history", () => {
  it("retains new citation evidence and local reference replies alongside legacy chats", () => {
    const storage = memoryStorage();
    const chat = createStoredChat("evidence-chat", "Цитата");
    chat.messages = [{ id: "e", role: "assistant", reply: {
      mode: "reference", lang: "ru", title: "Уточнение", evidence: [{ fragmentId: "6.2.11", statement: "Пояснение", quote: "Текст", document: "СН РК 3.02-01-2023", clause: "6.2.11", url: "https://new-shop.ksm.kz/", page: "30", edition: "2026", scope: "Многоквартирные здания" }],
    } }];
    expect(writeChatHistory(storage, [chat])).toBe(true);
    expect(readChatHistory(storage).chats[0]?.messages).toEqual(chat.messages);
  });
  it("round-trips the full structured assistant reply, language, cards and sources", () => {
    const storage = memoryStorage();
    const chat = createStoredChat("chat-one", "Алғашқы сұрақ", new Date("2026-12-06T10:00:00Z"));
    const messages: ChatMessage[] = [
      { id: "u1", role: "user", text: "Жатын бөлмені қалай жоспарлау керек?" },
      { id: "a1", role: "assistant", reply: structuredReply },
    ];
    const saved = updateChatMessages([chat], chat.id, messages, "Жаңа чат");

    expect(writeChatHistory(storage, saved)).toBe(true);
    const restored = readChatHistory(storage);
    expect(restored.hadError).toBe(false);
    expect(restored.chats).toEqual(saved);
    expect(restored.chats[0]?.messages[1]).toEqual({
      id: "a1",
      role: "assistant",
      reply: structuredReply,
    });
  });

  it("updates only the selected conversation and names it from its first question", () => {
    const first = createStoredChat("chat-one", "Новый чат", new Date("2026-12-06T10:00:00Z"));
    const second = createStoredChat("chat-two", "Новый чат", new Date("2026-12-06T11:00:00Z"));
    const messages: ChatMessage[] = [
      { id: "u1", role: "user", text: "  Какая   ширина коридора?  " },
    ];

    const next = updateChatMessages(
      [first, second],
      "chat-two",
      messages,
      "Новый чат",
      new Date("2026-12-06T12:00:00Z"),
    );

    expect(next[0]).toEqual(first);
    expect(next[1]?.title).toBe("Какая ширина коридора?");
    expect(next[1]?.messages).toEqual(messages);
    expect(next[1]?.createdAt).toBe(second.createdAt);
    expect(next[1]?.updatedAt).toBe("2026-12-06T12:00:00.000Z");
  });

  it("derives a bounded title locally without changing later follow-up titles", () => {
    const question = `  ${"А".repeat(100)}  `;
    const messages: ChatMessage[] = [
      { id: "u1", role: "user", text: question },
      { id: "u2", role: "user", text: "Второй вопрос не должен заменить название" },
    ];
    const title = titleFromFirstQuestion(messages, "Новый чат");
    expect(title).toHaveLength(80);
    expect(title.endsWith("…")).toBe(true);
  });

  it("keeps chat usable when storage reads fail", () => {
    const result = readChatHistory({
      getItem: () => {
        throw new Error("storage blocked");
      },
    });
    expect(result).toEqual({ chats: [], hadError: true });
  });

  it("reports quota/write failures instead of throwing", () => {
    const chat = createStoredChat("chat-one", "Новый чат");
    const saved = writeChatHistory(
      {
        setItem: () => {
          throw new Error("quota exceeded");
        },
      },
      [chat],
    );
    expect(saved).toBe(false);
  });

  it("ignores malformed records without breaking valid saved chats", () => {
    const storage = memoryStorage();
    const valid = createStoredChat("chat-one", "Сохранённый чат");
    storage.setItem(
      CHAT_HISTORY_STORAGE_KEY,
      JSON.stringify({ version: 1, chats: [valid, { id: "broken" }] }),
    );
    const result = readChatHistory(storage);
    expect(result.hadError).toBe(true);
    expect(result.chats).toEqual([valid]);
  });
});
