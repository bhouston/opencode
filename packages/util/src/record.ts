/**
 * Plain-record narrowing. Excludes arrays so JSON object checks don't accept tuples as key/value bags.
 * @ensures result === (typeof value === "object" && value !== null && !Array.isArray(value))
 */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
