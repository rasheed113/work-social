import { buildAiMemoryContext, normalizeAiMemoryInput, type AiMemoryRecord } from "./aiMemory.ts";

Deno.test("normalizes explicit memory without changing its meaning", () => {
  const result = normalizeAiMemoryInput({
    memory_key: " preferred_language ",
    memory_value: " Roman Urdu ",
    memory_type: "preference",
    source: "explicit",
    confidence: 1,
  }, "2026-12-14T12:00:00.000Z");
  if (result.memory_key !== "preferred_language" || result.memory_value !== "Roman Urdu" || result.expires_at !== null) {
    throw new Error("Explicit memory normalization failed.");
  }
});

Deno.test("rejects oversized and empty memory fields", () => {
  for (const value of [
    { memory_key: "", memory_value: "value", memory_type: "preference", source: "explicit", confidence: 1 },
    { memory_key: "x".repeat(129), memory_value: "value", memory_type: "preference", source: "explicit", confidence: 1 },
    { memory_key: "key", memory_value: "x".repeat(513), memory_type: "preference", source: "explicit", confidence: 1 },
  ]) {
    let rejected = false;
    try { normalizeAiMemoryInput(value, "2026-12-14T12:00:00.000Z"); } catch { rejected = true; }
    if (!rejected) throw new Error("Invalid memory size was accepted.");
  }
});

Deno.test("rejects secret-like memory values and keys", () => {
  for (const value of [
    { memory_key: "api_key", memory_value: "not-a-secret", memory_type: "preference", source: "explicit", confidence: 1 },
    { memory_key: "credential", memory_value: "password=abc123", memory_type: "preference", source: "explicit", confidence: 1 },
  ]) {
    let rejected = false;
    try { normalizeAiMemoryInput(value, "2026-12-14T12:00:00.000Z"); } catch { rejected = true; }
    if (!rejected) throw new Error("Secret-like memory was accepted.");
  }
});

Deno.test("rejects personal contact, account and sensitive-topic data", () => {
  const values = [
    { memory_key: "contact", memory_value: "user@example.com", memory_type: "preference", source: "explicit", confidence: 1 },
    { memory_key: "contact", memory_value: "+923001234567", memory_type: "preference", source: "explicit", confidence: 1 },
    { memory_key: "account", memory_value: "bank account number 123456789012", memory_type: "preference", source: "explicit", confidence: 1 },
    { memory_key: "health", memory_value: "medical diagnosis details", memory_type: "preference", source: "explicit", confidence: 1 },
  ];
  for (const value of values) {
    let rejected = false;
    try { normalizeAiMemoryInput(value, "2026-12-14T12:00:00.000Z"); } catch { rejected = true; }
    if (!rejected) throw new Error("Sensitive personal data was accepted.");
  }
});

Deno.test("requires high confidence for learned stable preferences", () => {
  let rejected = false;
  try {
    normalizeAiMemoryInput({ memory_key: "work_unit", memory_value: "pieces", memory_type: "workflow", source: "stable_preference", confidence: 0.7 }, "2026-12-14T12:00:00.000Z");
  } catch { rejected = true; }
  if (!rejected) throw new Error("Low-confidence learned memory was accepted.");
});

Deno.test("rejects invalid type, source, confidence and expired timestamps", () => {
  const base = { memory_key: "work_unit", memory_value: "pieces", memory_type: "workflow", source: "explicit", confidence: 1 };
  const invalid = [
    { ...base, memory_type: "secret" },
    { ...base, source: "automatic" },
    { ...base, confidence: 1.1 },
    { ...base, expires_at: "2026-12-13T00:00:00.000Z" },
  ];
  for (const value of invalid) {
    let rejected = false;
    try { normalizeAiMemoryInput(value, "2026-12-14T12:00:00.000Z"); } catch { rejected = true; }
    if (!rejected) throw new Error("Invalid memory metadata was accepted.");
  }
});

Deno.test("context includes only active safe memories and prioritizes confidence", () => {
  const records: AiMemoryRecord[] = [
    { id: "1", memory_key: "work_unit", memory_value: "pieces", memory_type: "workflow", source: "explicit", confidence: 1, expires_at: null, updated_at: "2026-12-10T00:00:00.000Z" },
    { id: "2", memory_key: "old_rate", memory_value: "64 PKR", memory_type: "workflow", source: "stable_preference", confidence: 0.9, expires_at: "2026-12-13T00:00:00.000Z", updated_at: "2026-12-12T00:00:00.000Z" },
    { id: "3", memory_key: "preferred_language", memory_value: "Roman Urdu", memory_type: "preference", source: "explicit", confidence: 0.95, expires_at: null, updated_at: "2026-12-11T00:00:00.000Z" },
    { id: "4", memory_key: "password", memory_value: "password=hidden", memory_type: "instruction", source: "explicit", confidence: 1, expires_at: null, updated_at: "2026-12-12T00:00:00.000Z" },
  ];
  const context = buildAiMemoryContext(records, "2026-12-14T12:00:00.000Z");
  if (!context.includes("work_unit") || !context.includes("preferred_language") || context.includes("old_rate") || context.includes("password")) {
    throw new Error("Memory context filtering failed.");
  }
  if (context.indexOf("work_unit") > context.indexOf("preferred_language")) throw new Error("Memory confidence ordering failed.");
});

Deno.test("returns empty context when there are no active memories", () => {
  const context = buildAiMemoryContext([], "2026-12-14T12:00:00.000Z");
  if (context !== "") throw new Error("Empty memory context should be empty.");
});
