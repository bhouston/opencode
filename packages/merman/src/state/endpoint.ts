/**
 * @ensures implies(scope === undefined || scope === "", result === "__start")
 * @ensures implies(scope !== undefined && scope !== "", result === scope + ".__start")
 */
export function stateDiagramStartMarkerId(scope?: string): string {
  return scope ? `${scope}.__start` : "__start"
}

/**
 * @ensures implies(scope === undefined || scope === "", result === "__end")
 * @ensures implies(scope !== undefined && scope !== "", result === scope + ".__end")
 */
export function stateDiagramEndMarkerId(scope?: string): string {
  return scope ? `${scope}.__end` : "__end"
}

/** @ensures implies(position === "from", result.endsWith("__start")) && implies(position === "to", result.endsWith("__end")) */
export function stateDiagramMarkerId(position: "from" | "to", scope?: string): string {
  return position === "from" ? stateDiagramStartMarkerId(scope) : stateDiagramEndMarkerId(scope)
}

/**
 * @ensures namesAreKept: implies(value !== "[*]", result === value)
 * @ensures implies(value === "[*]" && position === "from", result.endsWith("__start")) && implies(value === "[*]" && position === "to", result.endsWith("__end"))
 */
export function normalizeStateDiagramEndpoint(value: string, position: "from" | "to", scope?: string): string {
  return value === "[*]" ? stateDiagramMarkerId(position, scope) : value
}
