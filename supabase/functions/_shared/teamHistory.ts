export interface TeamHistoryCursor { occurred_at: string; id: string; }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeTeamIds(value: unknown): number[] {
  if (!Array.isArray(value)) throw new Error("Selected Team IDs must be an array.");
  if (value.length < 1 || value.length > 50) throw new Error("Select between 1 and 50 Teams.");
  const ids = value.map((item) => {
    const id = typeof item === "number" ? item : Number(item);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("A selected Team ID is invalid.");
    return id;
  });
  return [...new Set(ids)];
}

export function parseTeamHistoryCursor(value: unknown): TeamHistoryCursor | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || value.length > 512) throw new Error("History cursor is invalid.");
  let parsed: unknown;
  try { parsed = JSON.parse(value); } catch { throw new Error("History cursor is invalid."); }
  if (!parsed || typeof parsed !== "object") throw new Error("History cursor is invalid.");
  const cursor = parsed as Record<string, unknown>;
  if (typeof cursor.occurred_at !== "string" || !Number.isFinite(Date.parse(cursor.occurred_at))) throw new Error("History cursor timestamp is invalid.");
  if (typeof cursor.id !== "string" || !UUID.test(cursor.id)) throw new Error("History cursor record ID is invalid.");
  return { occurred_at: new Date(cursor.occurred_at).toISOString(), id: cursor.id };
}

export function makeTeamHistoryCursor(row: Record<string, unknown>): string {
  const occurredAt = typeof row.occurred_at === "string" ? row.occurred_at : "";
  const id = typeof row.id === "string" ? row.id : "";
  if (!Number.isFinite(Date.parse(occurredAt)) || !UUID.test(id)) throw new Error("Cannot create a cursor from an invalid history row.");
  return JSON.stringify({ occurred_at: new Date(occurredAt).toISOString(), id });
}

export function dateBoundary(date: unknown, endExclusive = false): string | null {
  if (date == null || date === "") return null;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("History dates must use YYYY-MM-DD.");
  const [year, month, day] = date.split("-").map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (!Number.isFinite(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== date) throw new Error("History date is invalid.");
  const parsed = new Date(date + "T00:00:00+05:00");
  if (!Number.isFinite(parsed.getTime())) throw new Error("History date is invalid.");
  if (endExclusive) parsed.setUTCDate(parsed.getUTCDate() + 1);
  return parsed.toISOString();
}
