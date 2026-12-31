import type { int } from "@verifyscript/core"

/**
 * @ensures implies(path === undefined || path === "", result === "")
 * @ensures notLonger: path === undefined || result.length <= path.length
 */
export function getFilename(path: string | undefined) {
  if (!path) return ""
  const trimmed = path.replace(/[/\\]+$/, "")
  const index = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"))
  return trimmed.slice(index + 1)
}

/**
 * @ensures implies(path === undefined || path === "", result === "")
 * @ensures implies(path !== undefined && path !== "", result.endsWith("/"))
 */
export function getDirectory(path: string | undefined) {
  if (!path) return ""
  const trimmed = path.replace(/[/\\]+$/, "")
  const parts = trimmed.split(/[/\\]/)
  return parts.slice(0, parts.length - 1).join("/") + "/"
}

/**
 * @requires maxLength >= 1
 * @ensures fits: result.length <= maxLength
 */
export function getFilenameTruncated(path: string | undefined, maxLength: int = 20) {
  const filename = getFilename(path)
  if (filename.length <= maxLength) return filename
  const lastDot = filename.lastIndexOf(".")
  const extension = lastDot <= 0 ? "" : filename.slice(lastDot)
  const available = maxLength - extension.length - 1
  if (available <= 0) return filename.slice(0, maxLength - 1) + "…"
  return filename.slice(0, available) + "…" + extension
}

/**
 * @ensures implies(maxLength <= 0, result === "")
 * @ensures shortTextIsKept: implies(maxLength > 0 && text.length <= maxLength, result === text)
 * @ensures usesTheWholeSpace: implies(maxLength > 0 && text.length > maxLength, result.length === maxLength)
 * @ensures keepsTheStart: implies(maxLength > 1 && text.length > maxLength, result.charCodeAt(0) === text.charCodeAt(0))
 */
export function truncateMiddle(text: string, maxLength: int = 20) {
  if (maxLength <= 0) return ""
  if (text.length <= maxLength) return text
  const available = maxLength - 1
  const start = Math.ceil(available / 2)
  const end = Math.floor(available / 2)
  if (end <= 0) return text.slice(0, start) + "…"
  return text.slice(0, start) + "…" + text.slice(-end)
}

/**
 * @ensures implies(result, value.length === 2 && value.endsWith(":"))
 * @ensures implies(value === "C:" || value === "z:", result)
 * @ensures implies(value === "1:" || value === "::" || value === "@:" || value === "[:" || value === "{:", !result)
 */
const isDrive = (value: string) => {
  if (value.length !== 2) return false
  const code = value.charCodeAt(0)
  return value[1] === ":" && ((code >= 65 && code <= 90) || (code >= 97 && code <= 122))
}

/**
 * @ensures !result.endsWith("/")
 * @ensures value.startsWith(result)
 * @ensures implies(!value.endsWith("/"), result === value)
 */
const trimTrailingSlashes = (value: string) => {
  /**
   * @invariant -1 <= i && i <= value.length - 1
   * @invariant implies(!value.endsWith("/"), i === value.length - 1)
   * @decreases i + 1
   */
  for (let i = value.length - 1; i >= 0; i--) {
    if (value[i] !== "/") return value.slice(0, i + 1)
  }
  return ""
}

/** @ensures implies(value.startsWith("\\\\"), result) && implies(value === "C:\\a", result) && implies(value === "/" || value === "/home/a" || value === "", !result) */
const isWindowsPath = (value: string) => value.charAt(1) === ":" || value.startsWith("\\\\")

/**
 * A comparable form of a directory path: forward slashes for Windows paths, no trailing slash except on roots.
 * @ensures implies(path === "", result === "")
 * @ensures onlyRootsKeepTheSlash: implies(result.endsWith("/"), result.length === 1 || result.length === 3)
 */
export function comparablePath(path: string) {
  const value = isWindowsPath(path) ? path.replaceAll("\\", "/") : path
  const trimmed = trimTrailingSlashes(value)
  if (!trimmed && value.startsWith("/")) return "/"
  if (isDrive(trimmed)) return `${trimmed}/`
  return trimmed
}

/**
 * Like `comparablePath`, plus case-insensitive normalization for Windows drive and UNC paths.
 * @ensures implies(path === "", result === "")
 */
export function comparablePathKey(path: string) {
  const key = comparablePath(path)
  return /^[a-z]:\//i.test(key) || key.startsWith("//") ? key.toLowerCase() : key
}

/** `child` is `parent` or inside it. Windows drive and UNC paths compare case-insensitively. */
export function containsDirectory(parent: string, child: string) {
  const root = comparablePathKey(parent)
  const target = comparablePathKey(child)
  return target === root || target.startsWith(root.endsWith("/") ? root : `${root}/`)
}

export function sameDirectory(a: string, b: string) {
  return containsDirectory(a, b) && containsDirectory(b, a)
}

const MACHINE_NAME = /^[a-z][a-z0-9-]{1,62}$/
const WORKSPACE_ID = /^wrk_[A-Za-z0-9_-]+$/

/**
 * Splits a machine path, `gpu:/work/a.png`, `gpu:~/a.png` or `win:C:\a.png`, or a workspace one, `wrk_…:/a.png`, into
 * its machine and path, as the server's `EnvironmentPath.parse` reads it. A Windows drive (`C:\a`), a URL, `local:` or a
 * relative rest is not one, nor a rest that starts with two slashes or backslashes, a network share or device path the
 * server refuses. `test/fixtures/machine-paths.json` holds the cases every client checks against.
 * @ensures implies(text === "", result === undefined)
 * @ensures notADrive: result === undefined || (result.machine.length >= 2 && result.machine !== "local")
 */
export function parseMachinePath(text: string): { machine: string; path: string } | undefined {
  const colon = text.indexOf(":")
  if (colon <= 1) return
  const machine = text.slice(0, colon)
  const path = text.slice(colon + 1)
  if (machine === "local" || /^[\\/]{2}/.test(path)) return
  // As the server roots them: a workspace takes `/`, `~` and `~/`; a machine also a drive and `~\`, on Windows.
  if (
    WORKSPACE_ID.test(machine)
      ? !/^(?:\/|~(?:$|\/))/.test(path)
      : !MACHINE_NAME.test(machine) || !/^(?:\/|~(?:$|[\\/])|[A-Za-z]:[\\/])/.test(path)
  )
    return
  return { machine, path }
}

/** @ensures implies(text === "", !result) */
export function isMachinePath(text: string) {
  const parsed = parseMachinePath(text)
  return parsed !== undefined
}

/** The server URL that reads a machine file, or lists a machine directory, with Windows separators as `/`. */
export function machineFileURL(server: string, text: string, action: "read" | "list" = "read") {
  const parsed = parseMachinePath(text)
  if (!parsed) return
  // Only drive and `~\` paths are Windows ones: a POSIX name may hold a `\`.
  const path = /^(?:[A-Za-z]:|~\\)/.test(parsed.path) ? parsed.path.replaceAll("\\", "/") : parsed.path
  const query = new URLSearchParams({ path: `${parsed.machine}:${path}` })
  return `${server.replace(/\/+$/, "")}/api/experimental/machine/file/${action}?${query}`
}

export function encodeFilePath(filepath: string): string {
  // Normalize Windows paths: convert backslashes to forward slashes
  const normalized = filepath.replace(/\\/g, "/")

  // Handle Windows absolute paths (D:/path -> /D:/path for proper file:// URLs)
  const rooted = /^[A-Za-z]:/.test(normalized) ? "/" + normalized : normalized

  // Encode each path segment (preserving forward slashes as path separators)
  // Keep the colon in Windows drive letters (`/C:/...`) so downstream file URL parsers
  // can reliably detect drives.
  return rooted
    .split("/")
    .map((segment, index) => {
      if (index === 1 && /^[A-Za-z]:$/.test(segment)) return segment
      return encodeURIComponent(segment)
    })
    .join("/")
}

const MAX_LINE_NUMBER = 1_000_000

interface LineRange {
  start: number
  end: number
}

const lineHashPattern = /^#L(\d+)(?:C\d+)?(?:-L?(\d+)(?:C\d+)?)?$/i

const lineHashSuffixPattern = /^(.*?)#L(\d+)(?:C\d+)?(?:-L?(\d+)(?:C\d+)?)?$/i

const lineColonSuffixPattern = /^(.*?):(\d+)(?::\d+)?(?:-(\d+)(?::\d+)?)?:?$/

/**
 * @ensures result === undefined || result.start <= result.end
 * @ensures anyOrder: result === undefined || (result.start === first && result.end === second) || (result.start === second && result.end === first)
 * @ensures (result !== undefined) === (Number.isSafeInteger(first) && Number.isSafeInteger(second) && first >= 1 && second >= 1 && first <= 1000000 && second <= 1000000)
 */
function toLineRange(first: number, second: number): LineRange | undefined {
  if (
    !Number.isSafeInteger(first) ||
    !Number.isSafeInteger(second) ||
    first < 1 ||
    second < 1 ||
    first > MAX_LINE_NUMBER ||
    second > MAX_LINE_NUMBER
  ) {
    return undefined
  }

  return {
    start: Math.min(first, second),
    end: Math.max(first, second),
  }
}

/**
 * @ensures implies(result, hash.startsWith("#L") || hash.startsWith("#l"))
 * @ensures implies(hash === "#L1" || hash === "#L1-L2" || hash === "#L1C2" || hash === "#L1C2-L3C4" || hash === "#L1-2", result)
 * @ensures implies(hash === "" || hash === "#L" || hash === "#Lx" || hash === "#L1-" || hash === "L1", !result)
 */
export function isLineRangeHash(hash: string) {
  return lineHashPattern.test(hash)
}

export function parsePathLineSuffix(input: string): { path: string; selection: LineRange | undefined } {
  const hashMatch = input.match(lineHashSuffixPattern)

  if (hashMatch) {
    const first = Number(hashMatch[2])
    const second = hashMatch[3] ? Number(hashMatch[3]) : first

    return {
      path: hashMatch[1] ?? "",
      selection: toLineRange(first, second),
    }
  }

  const colonMatch = input.match(lineColonSuffixPattern)

  if (colonMatch && !/^[a-z]:?$/i.test(colonMatch[1] ?? "")) {
    const first = Number(colonMatch[2])
    const second = colonMatch[3] ? Number(colonMatch[3]) : first

    return {
      path: colonMatch[1] ?? "",
      selection: toLineRange(first, second),
    }
  }

  return { path: input, selection: undefined }
}
