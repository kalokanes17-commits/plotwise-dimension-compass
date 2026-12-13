/** Why a chat request failed; each kind gets its own message, never one generic text. */
export type AssistantErrorKind = "offline" | "network" | "timeout" | "http" | "format" | "provider";

export class AssistantError extends Error {
  constructor(
    readonly kind: AssistantErrorKind,
    message = "",
    readonly status?: number,
  ) {
    super(message || kind);
    this.name = "AssistantError";
  }
}

function statusOf(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const record = error as Record<string, unknown>;
  for (const key of ["status", "statusCode"]) {
    const value = record[key];
    if (typeof value === "number" && value >= 400 && value <= 599) return value;
  }
  return undefined;
}

/** Sorts a failed request into a transport, timeout, HTTP or response-format failure. */
export function classifyRequestError(
  error: unknown,
  state: { timedOut: boolean; online: boolean },
): AssistantError {
  if (error instanceof AssistantError) return error;
  if (state.timedOut) return new AssistantError("timeout");
  const status = statusOf(error);
  if (status !== undefined) return new AssistantError("http", "", status);
  // fetch rejects with a TypeError when no HTTP response arrived at all.
  const text = error instanceof Error ? `${error.name} ${error.message}` : "";
  if (error instanceof TypeError || /failed to fetch|networkerror|load failed|network request failed/i.test(text)) {
    return new AssistantError(state.online ? "network" : "offline");
  }
  if (error instanceof SyntaxError || /json|unexpected token|unexpected end|deserializ|parse/i.test(text)) {
    return new AssistantError("format");
  }
  return new AssistantError("http");
}

/** The server must return either a reply or its own error text; anything else is a format failure. */
export function isProviderResult(
  value: unknown,
): value is { ok: true; reply: object } | { ok: false; error: string } {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (record["ok"] === true) return typeof record["reply"] === "object" && record["reply"] !== null;
  return record["ok"] === false && typeof record["error"] === "string";
}
