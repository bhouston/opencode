export * as BackgroundResult from "./background-result.js"

/**
 * Wraps a background result and its attributes in the event's XML-style envelope.
 * @ensures result === "<background-result " + attributes + ">\n" + body + "\n</background-result>"
 */
export function render(attributes: string, body: string) {
  return `<background-result ${attributes}>\n${body}\n</background-result>`
}
