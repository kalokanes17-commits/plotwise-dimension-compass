import { claudeProvider } from "./claude-provider";
import type { AssistantProvider } from "./types";

/**
 * Single switch point for the assistant backend. Model calls remain server-side.
 */
export function getAssistantProvider(): AssistantProvider {
  return claudeProvider;
}

export type * from "./types";
