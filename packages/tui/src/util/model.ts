export function parse(value: string) {
  const [providerID, ...modelID] = value.split("/")
  return { providerID, modelID: modelID.join("/") }
}

/**
 * Formats a provider and model ID, appending a variant only when supplied.
 * @ensures implies(model.variant === undefined, result === model.providerID + "/" + model.id)
 * @ensures implies(model.variant !== undefined, result === model.providerID + "/" + model.id + "/" + model.variant)
 */
export function formatRef(model: { providerID: string; id: string; variant?: string }) {
  const base = `${model.providerID}/${model.id}`
  const variant = model.variant
  return variant === undefined ? base : `${base}/${variant}`
}

/**
 * Reports a variant switch when provider and model are unchanged.
 * @ensures implies(previous !== undefined && previous.providerID === model.providerID && previous.id === model.id, result === "Switched variant to " + (model.variant ?? "default"))
 * @ensures implies(previous === undefined && models === undefined && model.variant === undefined, result === "Switched model to " + model.providerID + "/" + model.id)
 * @ensures implies(previous === undefined && models === undefined && model.variant !== undefined, result === "Switched model to " + model.providerID + "/" + model.id + "/" + model.variant)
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
