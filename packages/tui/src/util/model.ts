/**
 * @ensures value.startsWith(result.providerID)
 * @ensures noProviderSlash: !result.providerID.includes("/")
 * @ensures implies(!value.includes("/"), result.providerID === value && result.modelID === "")
 */
export function parse(value: string): { providerID: string; modelID: string } {
  const parts = value.split("/")
  return { providerID: parts[0], modelID: parts.slice(1).join("/") }
}

/**
 * @ensures implies(model.variant === undefined, result === model.providerID + "/" + model.id)
 * @ensures implies(model.variant !== undefined, result === model.providerID + "/" + model.id + "/" + model.variant)
 */
export function formatRef(model: { providerID: string; id: string; variant?: string }) {
  const ref = `${model.providerID}/${model.id}`
  return model.variant === undefined ? ref : `${ref}/${model.variant}`
}

/**
 * @ensures sameModel: implies(previous !== undefined && previous.providerID === model.providerID && previous.id === model.id, result === "Switched variant to " + (model.variant ?? "default"))
 * @ensures otherModel: implies(previous === undefined || previous.providerID !== model.providerID || previous.id !== model.id, result.startsWith("Switched model to "))
 */
export function switchLabel(
  model: { providerID: string; id: string; variant?: string },
  models?: readonly { providerID: string; id: string; name: string }[],
  previous?: { providerID: string; id: string; variant?: string },
) {
  if (previous?.providerID === model.providerID && previous.id === model.id)
    return `Switched variant to ${model.variant ?? "default"}`
  const display = models?.find((item) => item.providerID === model.providerID && item.id === model.id)?.name
  if (display === undefined) return `Switched model to ${formatRef(model)}`
  const variant = model.variant && model.variant !== "default" ? ` (${model.variant})` : ""
  return `Switched model to ${display}${variant}`
}
