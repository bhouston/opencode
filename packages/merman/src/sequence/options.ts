import type { BorderStyle } from "@opentui/core"

export const DEFAULT_MIN_PARTICIPANT_GAP = 18
export const DEFAULT_FRAGMENT_BORDER_STYLE = "rounded" satisfies BorderStyle

/**
 * @ensures result >= 1 && Number.isInteger(result)
 * @ensures implies(value === undefined || !Number.isFinite(value), result === 18)
 */
export function normalizeSequenceMinParticipantGap(value: number | undefined): number {
  return value === undefined || !Number.isFinite(value) ? DEFAULT_MIN_PARTICIPANT_GAP : Math.max(1, Math.floor(value))
}
