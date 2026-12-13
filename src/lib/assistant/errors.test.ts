import { describe, expect, it } from "vitest";
import { AssistantError, classifyRequestError, isProviderResult } from "./errors";

const up = { timedOut: false, online: true };

describe("classifyRequestError", () => {
  it("treats a fetch TypeError as a network failure, or offline when the browser is offline", () => {
    expect(classifyRequestError(new TypeError("Failed to fetch"), up).kind).toBe("network");
    expect(classifyRequestError(new TypeError("Failed to fetch"), { timedOut: false, online: false }).kind).toBe("offline");
  });
  it("reports a timeout when the time limit aborted the request", () => {
    expect(classifyRequestError(new DOMException("aborted", "AbortError"), { timedOut: true, online: true }).kind).toBe("timeout");
  });
  it("keeps the HTTP status of a server error", () => {
    const error = classifyRequestError(Object.assign(new Error("Bad Gateway"), { status: 502 }), up);
    expect([error.kind, error.status]).toEqual(["http", 502]);
  });
  it("reports an unreadable response as a format failure", () => {
    expect(classifyRequestError(new SyntaxError("Unexpected token < in JSON"), up).kind).toBe("format");
  });
  it("passes an already classified error through", () => {
    const original = new AssistantError("provider", "text");
    expect(classifyRequestError(original, up)).toBe(original);
  });
});

describe("isProviderResult", () => {
  it("accepts only a reply or a server error text", () => {
    expect(isProviderResult({ ok: true, reply: {} })).toBe(true);
    expect(isProviderResult({ ok: false, error: "x" })).toBe(true);
    expect(isProviderResult({ ok: true })).toBe(false);
    expect(isProviderResult("<html>")).toBe(false);
    expect(isProviderResult(undefined)).toBe(false);
  });
});
