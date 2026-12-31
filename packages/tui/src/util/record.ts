/** @ensures result === (typeof value === "object" && value !== null && !Array.isArray(value)) */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value)
}
