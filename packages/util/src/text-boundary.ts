import type { int } from "@verifyscript/core"

export * as TextBoundary from "./text-boundary.js"

/**
 * Clip text to a budget without ending or starting on half a character. `head` and `tail` count UTF-16 code units,
 * like `.length`. The result can be shorter than the budget by the part of the character at the cut, and
 * `head("😀", 1)` is empty. Boundaries are code points, not graphemes, and malformed input is kept as it is everywhere
 * except at the cut.
 */

/**
 * The first `limit` code units of `text`, without a high surrogate whose pair the limit cut off.
 * @requires limit >= 1
 * @ensures fits: result.length <= limit
 * @ensures text.startsWith(result)
 * @ensures shortTextIsKept: implies(text.length <= limit, result === text)
 * @ensures losesAtMostHalfACharacter: implies(text.length > limit, result.length >= limit - 1)
 * @ensures noHalfAtTheCut: implies(text.length > limit && result.length > 0, !(result.charCodeAt(result.length - 1) >= 0xd800 && result.charCodeAt(result.length - 1) <= 0xdbff) || result.length < limit)
 */
export function head(text: string, limit: int) {
  if (text.length <= limit) return text
  const code = text.charCodeAt(limit - 1)
  return text.slice(0, code >= 0xd800 && code <= 0xdbff ? limit - 1 : limit)
}

/**
 * The last `limit` code units of `text`, without a low surrogate whose pair the limit cut off.
 * @requires limit >= 1
 * @ensures fits: result.length <= limit
 * @ensures text.endsWith(result)
 * @ensures shortTextIsKept: implies(text.length <= limit, result === text)
 * @ensures losesAtMostHalfACharacter: implies(text.length > limit, result.length >= limit - 1)
 * @ensures noHalfAtTheCut: implies(text.length > limit && result.length === limit && limit > 0, !(result.charCodeAt(0) >= 0xdc00 && result.charCodeAt(0) <= 0xdfff))
 */
export function tail(text: string, limit: int) {
  if (text.length <= limit) return text
  const start = text.length - limit
  const code = text.charCodeAt(start)
  return text.slice(code >= 0xdc00 && code <= 0xdfff ? start + 1 : start)
}
