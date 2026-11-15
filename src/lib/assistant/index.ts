import { demoProvider } from "./demo-provider";
import type { AssistantProvider } from "./types";

/**
 * Single switch point for the assistant backend. Replace the demo provider with a
 * live provider (server function → Lovable AI Gateway + verified knowledge base) here.
 */
export function getAssistantProvider(): AssistantProvider {
  return demoProvider;
}

export type * from "./types";
