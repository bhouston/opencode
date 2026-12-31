// What the check assumes about three functions that the project imports. Nothing else reads this file.

declare module "string-width" {
  /** @ensures Number.isSafeInteger(result) && result >= 0 */
  export default function stringWidth(value: string): number
}

declare module "#string-width" {
  /** @ensures Number.isSafeInteger(result) && result >= 0 */
  export function stringWidth(value: string): number
}

declare module "entities" {
  /** @ensures implies(!value.includes("&"), result === value) */
  export function decodeHTMLStrict(value: string): string
}
