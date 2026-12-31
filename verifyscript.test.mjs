// Generated inputs for functions of the checked packages, most of which VerifyScript cannot verify.
// Run with: bun run verifyscript.test.mjs
import { findCounterexample } from "@verifyscript/core"
import { renderLatex } from "./packages/latex/src/render.ts"
import { inlineLatexText } from "./packages/latex/src/inline.ts"
import * as Locale from "./packages/locale/src/index.ts"
import { renderFlowchartDiagram } from "./packages/merman/src/flowchart/render.ts"
import { renderGanttDiagram } from "./packages/merman/src/gantt/diagram.ts"
import { renderGitGraphDiagram } from "./packages/merman/src/gitgraph/diagram.ts"
import { renderSequenceDiagram } from "./packages/merman/src/sequence/diagram.ts"
import { renderStateDiagram } from "./packages/merman/src/state/diagram.ts"
import { renderTimelineDiagram } from "./packages/merman/src/timeline/diagram.ts"
import { detectMermaidDiagram } from "./packages/merman/src/detect.ts"
import { collapseToolOutput } from "./packages/tui/src/util/collapse-tool-output.ts"
import { splitAddedPatch, splitPatchHunks } from "./packages/tui/src/util/diff.ts"
import { Locale as Text } from "./packages/tui/src/util/locale.ts"
import { marqueeText } from "./packages/tui/src/util/marquee.ts"
import { stringWidth } from "./packages/tui/src/util/string-width.ts"
import { base64Decode, base64Encode, checksum, sampledChecksum } from "./packages/util/src/encode.ts"
import { bytesToBase64, base64ToBytes } from "./packages/util/src/base64.ts"
import * as LineDiff from "./packages/util/src/line-diff.ts"
import {
  comparablePath,
  containsDirectory,
  parseMachinePath,
  parsePathLineSuffix,
  sameDirectory,
} from "./packages/util/src/path.ts"
import { parseSessionMention, sessionMentions } from "./packages/util/src/session-mention.ts"
import { getFilenameTruncated, truncateMiddle } from "./packages/util/src/path.ts"
import { cacheHitPercent } from "./packages/util/src/session-turn.ts"
import { TextBoundary } from "./packages/util/src/text-boundary.ts"
import * as Geometry from "./packages/merman/src/core/geometry.ts"
import { decodeMermaidText } from "./packages/merman/src/core/mermaid.ts"
import * as Model from "./packages/tui/src/util/model.ts"
import * as QR from "./packages/util/src/qr.ts"

let failed = 0
function check(name, input, property, numRuns = 5000) {
  const failure = findCounterexample(input, property, { numRuns })
  if (failure) failed++
  console.log(failure ? `FAILED ${name}: ${JSON.stringify(failure.input)}` : `no counterexample: ${name}`)
}

const pick = (integer, list) => list[integer(0, list.length - 1)]
const text = (integer, letters, max) => Array.from({ length: integer(0, max) }, () => pick(integer, letters)).join("")
const words = ["a", "B", "é", "漢", "😀", "👩‍👩‍👧", " ", "e\u0301"]
const node = (integer) => pick(integer, ["A", "B", "C", "D"])
const lines = (integer, header, line) =>
  [header, ...Array.from({ length: integer(1, 6) }, () => line(integer))].join("\n")
const shows = (drawing, source, labels) =>
  (source.slice(source.indexOf("\n")).match(labels) ?? []).every((label) => drawing.includes(label))

// Verified functions: a failure here would be a wrong proof
const point = (i) => ({ x: i(-9, 9), y: i(-9, 9) })
const direction = (i) => pick(i, ["left", "right", "up", "down"])
check(
  "snapCoordinate",
  (i) => ({ source: i(-9, 9), target: i(-9, 9), tolerance: i(-2, 5) }),
  ({ source, target, tolerance }) =>
    Geometry.snapCoordinate(source, target, tolerance) === (Math.abs(source - target) <= tolerance ? target : source),
)
check(
  "directionBetween",
  (i) => ({ from: point(i), to: point(i) }),
  ({ from, to }) => (Geometry.directionBetween(from, to) === undefined) === ((from.x === to.x) === (from.y === to.y)),
)
check(
  "advanceCoordinate",
  (i) => ({ origin: i(-9, 9), direction: direction(i), distance: i(-9, 9) }),
  ({ origin, direction, distance }) =>
    Math.abs(Geometry.advanceCoordinate(origin, direction, distance) - origin) === Math.abs(distance),
)
check(
  "centeredSpanStart and midpoint",
  (i) => {
    const start = i(-9, 9)
    return { span: { start, end: start + i(0, 9) }, width: i(0, 9) }
  },
  ({ span, width }) => {
    const left = Geometry.centeredSpanStart(span, width)
    const middle = Geometry.midpoint(span)
    return (
      (width > span.end - span.start + 1 || (left >= span.start && left + width - 1 <= span.end)) &&
      span.start <= middle &&
      middle <= span.end
    )
  },
)
check(
  "orthogonalPath",
  (i) => ({ start: point(i), end: point(i), terminalClearance: i(1, 5) }),
  ({ start, end, terminalClearance }) => {
    const path = Geometry.orthogonalPath(start, end, { terminalClearance })
    return (
      path.length >= 1 &&
      path.length <= 4 &&
      path.slice(1).every((next, index) => next.x === path[index].x || next.y === path[index].y)
    )
  },
)
check(
  "the shortening functions",
  (i) => ({ value: text(i, words, 12), limit: i(1, 12) }),
  ({ value, limit }) =>
    [
      TextBoundary.head,
      TextBoundary.tail,
      truncateMiddle,
      getFilenameTruncated,
      Text.truncate,
      Text.truncateMiddle,
    ].every((shorten) => shorten(value, limit).length <= limit) &&
    (limit < 2 || Text.truncateLeft(value, limit).length <= limit),
)
check(
  "cacheHitPercent",
  (i) => ({
    input: pick(i, [0, 1, 100, 1e308, Infinity, NaN]),
    read: pick(i, [0, 1, 100, 1e308, Infinity, NaN]),
    write: i(0, 100),
  }),
  ({ input, read, write }) => {
    const result = cacheHitPercent({ input, output: 0, reasoning: 0, cache: { read, write } })
    return result === undefined || (!(result < 0) && !(result > 100))
  },
)
check(
  "model references",
  (i) => ({ value: text(i, ["a", "/", "b"], 6) }),
  ({ value }) => {
    const { providerID, modelID } = Model.parse(value)
    return value === (value.includes("/") ? Model.formatRef({ providerID, id: modelID }) : providerID)
  },
)
check(
  "decodeMermaidText",
  (i) => ({ value: text(i, words, 12) }),
  ({ value }) => decodeMermaidText(value) === value,
)

// packages/util
check(
  "base64Decode(base64Encode(text)) is the text",
  (i) => ({ value: text(i, words, 12) }),
  ({ value }) => base64Decode(base64Encode(value)) === value,
)
check(
  "base64ToBytes(bytesToBase64(bytes)) is the bytes",
  (i) => ({ bytes: Array.from({ length: i(0, 20) }, () => i(0, 255)) }),
  ({ bytes }) => [...base64ToBytes(bytesToBase64(Uint8Array.from(bytes)))].join() === bytes.join(),
)
check(
  "sampledChecksum of a short text is its checksum",
  (i) => ({ value: text(i, words, 12) }),
  ({ value }) => sampledChecksum(value) === checksum(value),
)
const path = (i) => pick(i, ["/", "C:\\", "c:/", "\\\\srv\\", ""]) + text(i, ["a", "B", "/", "\\"], 8)
check(
  "comparablePath applied twice changes nothing",
  (i) => ({ value: path(i) }),
  ({ value }) => comparablePath(comparablePath(value)) === comparablePath(value),
)
check(
  "a directory contains itself",
  (i) => ({ value: path(i) }),
  ({ value }) => containsDirectory(value, value) && sameDirectory(value, value),
)
check(
  "parseMachinePath splits at the first colon",
  (i) => ({ value: pick(i, ["gpu", "a", "wrk_1", "C", "local"]) + ":" + text(i, ["/", "~", "\\", "C:", "a"], 5) }),
  ({ value }) => {
    const parsed = parseMachinePath(value)
    return parsed === undefined || `${parsed.machine}:${parsed.path}` === value
  },
)
check(
  "parsePathLineSuffix returns an ordered range",
  (i) => ({ value: "a.ts" + pick(i, [":", "#L"]) + i(0, 20) + pick(i, ["", "-", ":"]) + i(0, 20) }),
  ({ value }) => {
    const { path, selection } = parsePathLineSuffix(value)
    return (
      value.startsWith(path) && (selection === undefined || (selection.start >= 1 && selection.start <= selection.end))
    )
  },
)
check(
  "session mentions are parts of the text",
  (i) => ({ value: text(i, ["ses_abcdefghijklmnopqrstuvwxyz", "@session:", " ", "x"], 6) }),
  ({ value }) =>
    sessionMentions(value).every(
      (mention) =>
        value.slice(mention.start, mention.end) === mention.text &&
        parseSessionMention(mention.text)?.id === mention.id,
    ),
)
check(
  "a QR code is square with 17 + 4 * version modules",
  (i) => ({ value: text(i, words, 40) }),
  ({ value }) => {
    const modules = QR.encode(value)
    return (
      (modules.length - 17) % 4 === 0 && modules.length >= 21 && modules.every((row) => row.length === modules.length)
    )
  },
  200,
)
check(
  "a line diff applies to both texts",
  (i) => ({ before: text(i, ["a\n", "b\n", "c\n", "d"], 8), after: text(i, ["a\n", "b\n", "c\n", "d"], 8) }),
  ({ before, after }) => {
    const diff = LineDiff.bounded("f", before, after)
    return diff.hunks.every(
      (hunk) =>
        hunk.lines.filter((line) => line[0] === " " || line[0] === "-").length === hunk.oldLines &&
        hunk.lines.filter((line) => line[0] === " " || line[0] === "+").length === hunk.newLines,
    )
  },
)

// packages/locale
check(
  "strip removes the locale of a path",
  (i) => ({ locale: pick(i, Locale.LOCALES), path: "/" + text(i, ["a", "b"], 4) }),
  ({ locale, path }) => Locale.strip(`/${locale}${path}`) === path,
)
check(
  "a language tag selects its own locale",
  (i) => ({ locale: pick(i, Locale.LOCALES) }),
  ({ locale }) => Locale.detectFromLanguages([Locale.tag(locale)]) === locale,
)
check(
  "the cookie of a locale gives the locale",
  (i) => ({ locale: pick(i, Locale.LOCALES) }),
  ({ locale }) => Locale.localeFromCookieHeader(Locale.cookie(locale)) === locale,
)

// packages/latex
const latex = (i) =>
  text(
    i,
    [
      "x",
      "2",
      "+",
      "\\frac{a}{b}",
      "\\sqrt{x}",
      "x^2",
      "x_i",
      "{a+b}",
      "\\alpha",
      "\\left(x\\right)",
      "\\begin{matrix}a&b\\\\c&d\\end{matrix}",
      " ",
    ],
    6,
  )
check(
  "a LaTeX layout is a rectangle",
  (i) => ({ source: latex(i) }),
  ({ source }) => {
    const layout = renderLatex(source)
    return (
      layout.cells.length === layout.height &&
      layout.cells.every((row) => row.length === layout.width) &&
      layout.toString().split("\n").length === Math.max(1, layout.height)
    )
  },
)
check(
  "inline LaTeX is one line",
  (i) => ({ source: latex(i) }),
  ({ source }) => !(inlineLatexText(source) ?? "").includes("\n"),
)

// packages/tui/src/util
check(
  "collapseToolOutput keeps its limits",
  (i) => ({ value: text(i, ["a", "b", "\n"], 30), lines: i(1, 5), chars: i(1, 20) }),
  ({ value, lines, chars }) => {
    const { output } = collapseToolOutput(value, lines, chars)
    return output.split("\n").length <= lines && Array.from(output).length <= chars
  },
)
check(
  "splitAddedPatch keeps every line",
  (i) => ({ count: i(1, 20), size: i(1, 7) }),
  ({ count, size }) => {
    const added = Array.from({ length: count }, (_, index) => "+" + index)
    const chunks = splitAddedPatch(`--- /dev/null\n+++ b/f\n@@ -0,0 +1,${count} @@\n${added.join("\n")}\n`, size)
    return chunks !== undefined && chunks.flatMap((chunk) => chunk.lines).join() === added.join()
  },
)
check(
  "splitPatchHunks returns each hunk of one file",
  (i) => ({ hunks: i(2, 5), line: pick(i, [" a", "-a", "+a", "-a\n+b"]) }),
  ({ hunks, line }) => {
    const patch =
      "--- a/f\n+++ b/f\n" +
      Array.from({ length: hunks }, (_, index) => `@@ -${index * 9 + 1} +${index * 9 + 1} @@\n${line}\n`).join("")
    return splitPatchHunks(patch).length === hunks
  },
)
check(
  "truncateWidth keeps its limit",
  (i) => ({ value: text(i, words, 12), width: i(1, 12) }),
  ({ value, width }) => stringWidth(Text.truncateWidth(value, width)) <= width,
)
check(
  "marqueeText keeps its width",
  (i) => ({ value: text(i, words, 12), width: i(0, 12), offset: i(0, 40) }),
  ({ value, width, offset }) => stringWidth(marqueeText(value, width, offset)) <= width,
)

// packages/merman
const label = (i) => pick(i, ["", "yes", "漢字", "a b"])
const flowchart = (i) => ({
  source: lines(i, `graph ${pick(i, ["TD", "LR", "BT", "RL"])}`, (i) => {
    const value = label(i)
    return `${node(i)} ${pick(i, ["-->", "---", "-.->", "==>"])}${value ? `|${value}|` : ""} ${node(i)}`
  }),
})
check(
  "a flowchart shows its labels",
  flowchart,
  ({ source }) =>
    detectMermaidDiagram(source) === "flowchart" && shows(renderFlowchartDiagram(source), source, /[ABCD]|yes|漢字/g),
  300,
)
check(
  "a sequence diagram shows its labels",
  (i) => ({
    source: lines(
      i,
      "sequenceDiagram",
      (i) => `${node(i)}${pick(i, ["->>", "-->>", "-x", "-)"])}${node(i)}: ${label(i) || "m"}`,
    ),
  }),
  ({ source }) =>
    detectMermaidDiagram(source) === "sequence" && shows(renderSequenceDiagram(source), source, /yes|a b|漢字|[ABCD]/g),
  300,
)
check(
  "a state diagram shows its labels",
  (i) => ({
    source: lines(i, "stateDiagram-v2", (i) => `${pick(i, ["[*]", "A", "B"])} --> ${node(i)}${pick(i, ["", " : go"])}`),
  }),
  ({ source }) => detectMermaidDiagram(source) === "state" && shows(renderStateDiagram(source), source, /[ABCD]|go/g),
  300,
)
check(
  "a Gantt chart shows its labels",
  (i) => ({
    source: lines(i, "gantt", (i) => `${node(i)} : 2024-01-0${i(1, 9)}, ${i(1, 9)}${pick(i, ["d", "h", "w"])}`),
  }),
  ({ source }) => detectMermaidDiagram(source) === "gantt" && shows(renderGanttDiagram(source), source, /[ABCD]/g),
  300,
)
check(
  "a Git graph shows its labels",
  (i) => ({ commits: i(1, 12) }),
  ({ commits }) => renderGitGraphDiagram("gitGraph\n" + "commit\n".repeat(commits)).includes("main"),
  100,
)
check(
  "a timeline shows its labels",
  (i) => ({ source: lines(i, "timeline", (i) => `${i(1990, 2020)} : ${label(i) || "e"}`) }),
  ({ source }) =>
    detectMermaidDiagram(source) === "timeline" && shows(renderTimelineDiagram(source), source, /yes|a b|漢字|\d+/g),
  300,
)

if (failed) process.exit(1)
