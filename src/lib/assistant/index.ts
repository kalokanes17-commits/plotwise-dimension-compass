import { liveProvider } from "./live-provider";
import type { AssistantProvider } from "./types";

/**
 * Single switch point for the assistant backend. Gemini calls remain server-side.
 */
export function getAssistantProvider(): AssistantProvider {
  return liveProvider;
}

export type * from "./types";
