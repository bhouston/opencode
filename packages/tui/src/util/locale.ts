import type { int } from "@verifyscript/core"
import { stringWidth } from "./string-width"

export function titlecase(str: string) {
  return str.replace(/\b\w/g, (c) => c.toUpperCase())
}

export function time(input: number): string {
  const date = new Date(input)
  return date.toLocaleTimeString(undefined, { timeStyle: "short" })
}

export function datetime(input: number): string {
  const date = new Date(input)
  const localTime = time(input)
  const localDate = date.toLocaleDateString()
  return `${localTime} · ${localDate}`
}

/**
 * @requires 0 <= num
 * @ensures implies(num < 1000, result === String(num))
 * @ensures implies(1000 <= num && num < 999950, result.endsWith("K"))
 * @ensures implies(num >= 999950, result.endsWith("M"))
 */
export function number(num: int): string {
  // 999950+ would round to "1000.0K"
  if (num >= 999950) {
    return (num / 1000000).toFixed(1) + "M"
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K"
  }
  return num.toString()
}

export { duration } from "../../../util/src/duration"

/**
 * @requires len >= 1
 * @ensures fits: result.length <= len
 * @ensures shortTextIsKept: implies(str.length <= len, result === str)
 * @ensures implies(str.length > len, result.length === len && result.endsWith("…") && str.startsWith(result.slice(0, len - 1)))
 */
export function truncate(str: string, len: int): string {
  if (str.length <= len) return str
  return str.slice(0, len - 1) + "…"
}

const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" })

export function graphemes(str: string) {
  return Array.from(graphemeSegmenter.segment(str), (item) => item.segment)
}

export function takeWidth(str: string, width: number) {
  if (width <= 0) return ""
  if (stringWidth(str) <= width) return str

  const result: string[] = []
  let used = 0
  for (const segment of graphemes(str)) {
    const next = stringWidth(segment)
    if (used + next > width) break
    result.push(segment)
    used += next
  }
  return result.join("")
}

export function truncateWidth(str: string, width: number): string {
  if (width <= 0) return ""
  if (stringWidth(str) <= width) return str
  if (width === 1) return "…"
  return takeWidth(str, width - 1) + "…"
}

/**
 * @requires len >= 2
 * @ensures fits: result.length <= len
 * @ensures shortTextIsKept: implies(str.length <= len, result === str)
 * @ensures implies(str.length > len, result.length === len && result.startsWith("…") && str.endsWith(result.slice(1)))
 */
export function truncateLeft(str: string, len: int): string {
  if (str.length <= len) return str
  return "…" + str.slice(-(len - 1))
}

/**
 * @ensures implies(maxLength <= 0, result === "")
 * @ensures shortTextIsKept: implies(maxLength > 0 && str.length <= maxLength, result === str)
 * @ensures usesTheWholeSpace: implies(maxLength > 0 && str.length > maxLength, result.length === maxLength)
 * @ensures keepsTheStart: implies(maxLength > 1 && str.length > maxLength, result.startsWith(str.slice(0, 1)))
 */
export function truncateMiddle(str: string, maxLength: int = 35): string {
  if (maxLength <= 0) return ""
  if (str.length <= maxLength) return str

  const ellipsis = "…"
  const keepStart = Math.ceil((maxLength - ellipsis.length) / 2)
  const keepEnd = Math.floor((maxLength - ellipsis.length) / 2)
  if (keepEnd <= 0) return str.slice(0, keepStart) + ellipsis

  return str.slice(0, keepStart) + ellipsis + str.slice(-keepEnd)
}

export * as Locale from "./locale"
