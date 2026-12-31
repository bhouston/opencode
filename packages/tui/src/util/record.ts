/**
 * Excludes null and arrays from object records.
 * @ensures result === (value !== null && typeof value === "object" && !Array.isArray(value))
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value)
}
