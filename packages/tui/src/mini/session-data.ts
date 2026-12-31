import type { FooterView, MiniFormRequest, MiniPermissionRequest } from "./types"

export function pickBlockerView(input: { permission?: MiniPermissionRequest; form?: MiniFormRequest }): FooterView {
  if (input.permission) return { type: "permission", request: input.permission }
  if (input.form) return { type: "form", request: input.form }
  return { type: "prompt" }
}

/**
 * Labels a pending blocker and leaves a prompt without a status label.
 * @ensures implies(view.type === "permission", result === "awaiting permission")
 * @ensures implies(view.type === "form", result === "awaiting form")
 * @ensures implies(view.type === "prompt", result === "")
 */
export function blockerStatus(view: FooterView) {
  if (view.type === "permission") return "awaiting permission"
  if (view.type === "form") return "awaiting form"
  return ""
}
