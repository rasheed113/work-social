import { dateBoundary, makeTeamHistoryCursor, normalizeTeamIds, parseTeamHistoryCursor } from "./teamHistory.ts";

Deno.test("normalizes selected Team IDs and removes duplicates", () => {
  const ids = normalizeTeamIds([12, "13", 12]);
  if (ids.join(",") !== "12,13") throw new Error("Team ID normalization failed.");
});

Deno.test("rejects empty, excessive and unsafe Team selections", () => {
  for (const value of [[], Array.from({ length: 51 }, (_, i) => i + 1), [0], [1.5], [Number.MAX_SAFE_INTEGER + 1]]) {
    let rejected = false;
    try { normalizeTeamIds(value); } catch { rejected = true; }
    if (!rejected) throw new Error("Invalid Team selection was accepted.");
  }
});

Deno.test("validates and round-trips keyset pagination cursor", () => {
  const row = { id: "123e4567-e89b-42d3-a456-426614174000", occurred_at: "2026-12-14T10:00:00.000Z" };
  const cursor = makeTeamHistoryCursor(row);
  const parsed = parseTeamHistoryCursor(cursor);
  if (parsed?.id !== row.id || parsed.occurred_at !== row.occurred_at) throw new Error("Cursor round trip failed.");
});

Deno.test("rejects malformed cursor fields", () => {
  for (const value of ["not-json", "{}", JSON.stringify({ occurred_at: "yesterday", id: "bad" })]) {
    let rejected = false;
    try { parseTeamHistoryCursor(value); } catch { rejected = true; }
    if (!rejected) throw new Error("Malformed cursor was accepted.");
  }
});

Deno.test("uses Karachi date boundaries and inclusive end dates", () => {
  const start = dateBoundary("2026-12-14");
  const end = dateBoundary("2026-12-14", true);
  if (start !== "2026-12-13T19:00:00.000Z" || end !== "2026-12-14T19:00:00.000Z") {
    throw new Error("Karachi date boundary calculation failed.");
  }
});
