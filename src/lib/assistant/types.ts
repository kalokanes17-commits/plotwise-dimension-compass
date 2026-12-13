import type { AssistantErrorKind } from "./errors";
import type { DimensionEntry } from "@/data/dimensions";
import type { Lang } from "@/lib/i18n/dictionary";
import type { FloorPlan } from "@/lib/plan/types";

export type AssistantMode = "demo" | "live" | "reference";

export interface ReplyEvidence {
  fragmentId: string;
  statement: string;
  quote: string;
  document: string;
  clause: string;
  url: string;
  page: string;
  edition: string;
  scope: string;
  /** Direct link to the official PDF, set only for documents with a confirmed official file. */
  officialUrl?: string;
  /** Page inside the official PDF (differs from the page of the uploaded collection). */
  officialPage?: number;
}

/** A citation the reply relies on. `verified: false` must be shown as "needs verification". */
export interface ReplySource {
  document: string;
  clause?: string | undefined;
  verified: boolean;
}

/** Structured reply so any provider (demo or a real model) renders through the same card. */
export interface AssistantReply {
  mode: AssistantMode;
  lang: Lang;
  title: string;
  evidence?: ReplyEvidence[];
  /** "ai" — a live reply whose answering model is not the labeled one; shown with the neutral assistant name. */
  provider?: "anthropic-claude" | "ai";
  /** Preliminary layout sketch built by the app from a structured specification. */
  plan?: FloorPlan;
  intro?: string | undefined;
  results?: { label: string; value: string; formula?: string | undefined }[] | undefined;
  steps?: string[] | undefined;
  entries?: DimensionEntry[] | undefined;
  considerations?: string[] | undefined;
  clarify?: string[] | undefined;
  sources?: ReplySource[] | undefined;
  notices?: { tone: "info" | "caution"; text: string }[] | undefined;
  links?: ("library" | "calculator")[] | undefined;
  libraryCategory?: DimensionEntry["category"] | undefined;
}

export type ChatMessage =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; reply: AssistantReply }
  | { id: string; role: "error"; text: string; kind?: AssistantErrorKind | undefined };

export interface AssistantRequest {
  messages: ChatMessage[];
  /** Language the reply must be written in (the interface language). */
  lang: Lang;
  signal?: AbortSignal | undefined;
}

/**
 * Contract every assistant backend implements. To connect a real model, add a provider
 * that calls a server function (keeping API keys server-side) and returns AssistantReply.
 */
export interface AssistantProvider {
  id: string;
  mode: AssistantMode;
  respond(request: AssistantRequest): Promise<AssistantReply>;
}
