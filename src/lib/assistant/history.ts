import { CATEGORIES, STATUSES, type DimensionEntry } from "@/data/dimensions";
import { isFloorPlan } from "@/lib/plan/types";
import type { AssistantReply, ChatMessage } from "./types";

export const CHAT_HISTORY_STORAGE_KEY = "plotwise.chats.v1";
const MAX_TITLE_LENGTH = 80;

export interface StoredChat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

interface StorageReader {
  getItem(key: string): string | null;
}

interface StorageWriter {
  setItem(key: string, value: string): void;
}

export interface ChatHistoryReadResult {
  chats: StoredChat[];
  hadError: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isLocalized = (value: unknown) =>
  isRecord(value) && typeof value["ru"] === "string" && typeof value["kz"] === "string";

const isStringArray = (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

function isDimensionEntry(value: unknown): value is DimensionEntry {
  if (!isRecord(value)) return false;
  const norm = value["norm"];
  return (
    typeof value["id"] === "string" &&
    CATEGORIES.some((category) => category.id === value["category"]) &&
    isLocalized(value["name"]) &&
    typeof value["value"] === "string" &&
    ["m", "cm", "m2", "ratio", "text"].includes(String(value["unit"])) &&
    isLocalized(value["note"]) &&
    STATUSES.includes(value["status"] as (typeof STATUSES)[number]) &&
    (value["source"] === undefined || isLocalized(value["source"])) &&
    isStringArray(value["topics"]) &&
    (norm === undefined ||
      (isRecord(norm) &&
        typeof norm["document"] === "string" &&
        isLocalized(norm["title"]) &&
        isLocalized(norm["edition"]) &&
        typeof norm["clause"] === "string" &&
        isLocalized(norm["page"]) &&
        isLocalized(norm["scope"]) &&
        typeof norm["url"] === "string" &&
        typeof norm["checkedAt"] === "string"))
  );
}

export function isAssistantReply(value: unknown): value is AssistantReply {
  if (!isRecord(value)) return false;
  const results = value["results"];
  const sources = value["sources"];
  const notices = value["notices"];
  const links = value["links"];
  const entries = value["entries"];

  return (
    (value["mode"] === "demo" || value["mode"] === "live" || value["mode"] === "reference") &&
    (value["lang"] === "ru" || value["lang"] === "kz") &&
    typeof value["title"] === "string" &&
    (value["evidence"] === undefined || (Array.isArray(value["evidence"]) && value["evidence"].every((e) =>
      isRecord(e) && ["fragmentId", "statement", "quote", "document", "clause", "url", "page", "edition", "scope"].every((key) => typeof e[key] === "string") &&
      (e["officialUrl"] === undefined || typeof e["officialUrl"] === "string") && (e["officialPage"] === undefined || typeof e["officialPage"] === "number")
    ))) &&
    (value["plan"] === undefined || isFloorPlan(value["plan"])) &&
    (value["intro"] === undefined || typeof value["intro"] === "string") &&
    (value["steps"] === undefined || isStringArray(value["steps"])) &&
    (value["considerations"] === undefined || isStringArray(value["considerations"])) &&
    (value["clarify"] === undefined || isStringArray(value["clarify"])) &&
    (entries === undefined || (Array.isArray(entries) && entries.every(isDimensionEntry))) &&
    (results === undefined ||
      (Array.isArray(results) &&
        results.every(
          (result) =>
            isRecord(result) &&
            typeof result["label"] === "string" &&
            typeof result["value"] === "string" &&
            (result["formula"] === undefined || typeof result["formula"] === "string"),
        ))) &&
    (sources === undefined ||
      (Array.isArray(sources) &&
        sources.every(
          (source) =>
            isRecord(source) &&
            typeof source["document"] === "string" &&
            typeof source["verified"] === "boolean" &&
            (source["clause"] === undefined || typeof source["clause"] === "string"),
        ))) &&
    (notices === undefined ||
      (Array.isArray(notices) &&
        notices.every(
          (notice) =>
            isRecord(notice) &&
            (notice["tone"] === "info" || notice["tone"] === "caution") &&
            typeof notice["text"] === "string",
        ))) &&
    (links === undefined ||
      (Array.isArray(links) &&
        links.every((link) => link === "library" || link === "calculator"))) &&
    (value["libraryCategory"] === undefined ||
      CATEGORIES.some((category) => category.id === value["libraryCategory"]))
  );
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!isRecord(value) || typeof value["id"] !== "string") return false;
  if (value["role"] === "user" || value["role"] === "error") {
    return typeof value["text"] === "string";
  }
  return value["role"] === "assistant" && isAssistantReply(value["reply"]);
}

/** A title is derived locally from the first question; no model request is involved. */
export function titleFromFirstQuestion(messages: ChatMessage[], fallback: string): string {
  const question = messages
    .find((message) => message.role === "user")
    ?.text.trim()
    .replace(/\s+/g, " ");
  if (!question) return fallback;
  return question.length > MAX_TITLE_LENGTH
    ? `${question.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`
    : question;
}

export function createStoredChat(id: string, title: string, now = new Date()): StoredChat {
  const timestamp = now.toISOString();
  return { id, title, createdAt: timestamp, updatedAt: timestamp, messages: [] };
}

export function createChatId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Called only from effects and event handlers, never during SSR or render. */
export function getBrowserChatStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function sortChats(chats: StoredChat[]): StoredChat[] {
  return [...chats].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function updateChatMessages(
  chats: StoredChat[],
  chatId: string,
  messages: ChatMessage[],
  fallbackTitle: string,
  now = new Date(),
): StoredChat[] {
  return chats.map((chat) =>
    chat.id === chatId
      ? {
          ...chat,
          title: titleFromFirstQuestion(messages, fallbackTitle),
          updatedAt: now.toISOString(),
          messages,
        }
      : chat,
  );
}

export function readChatHistory(storage: StorageReader | null): ChatHistoryReadResult {
  if (!storage) return { chats: [], hadError: true };
  try {
    const raw = storage.getItem(CHAT_HISTORY_STORAGE_KEY);
    if (!raw) return { chats: [], hadError: false };
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed["version"] !== 1 || !Array.isArray(parsed["chats"])) {
      return { chats: [], hadError: true };
    }

    let hadError = false;
    const chats: StoredChat[] = [];
    for (const candidate of parsed["chats"]) {
      if (
        !isRecord(candidate) ||
        typeof candidate["id"] !== "string" ||
        typeof candidate["title"] !== "string" ||
        typeof candidate["createdAt"] !== "string" ||
        typeof candidate["updatedAt"] !== "string" ||
        !Array.isArray(candidate["messages"])
      ) {
        hadError = true;
        continue;
      }
      const messages = candidate["messages"].filter(isChatMessage);
      if (messages.length !== candidate["messages"].length) hadError = true;
      chats.push({
        id: candidate["id"],
        title: candidate["title"],
        createdAt: candidate["createdAt"],
        updatedAt: candidate["updatedAt"],
        messages,
      });
    }
    return { chats: sortChats(chats), hadError };
  } catch {
    return { chats: [], hadError: true };
  }
}

/** Storage failures leave the in-memory chat usable and are reported to the interface. */
export function writeChatHistory(storage: StorageWriter | null, chats: StoredChat[]): boolean {
  if (!storage) return false;
  try {
    storage.setItem(
      CHAT_HISTORY_STORAGE_KEY,
      JSON.stringify({ version: 1, chats: sortChats(chats) }),
    );
    return true;
  } catch {
    return false;
  }
}
