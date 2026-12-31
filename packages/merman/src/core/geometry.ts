import type { int } from "@verifyscript/core"

export type DiagramAxis = "x" | "y"
export type DiagramDirection = "up" | "down" | "left" | "right"
export type DiagramSide = "left" | "right" | "top" | "bottom"

export interface DiagramPoint {
  x: int
  y: int
}

export interface DiagramBounds {
  left: int
  top: int
  width: int
  height: int
  centerX: int
  centerY: int
}

export interface DiagramSegment {
  from: DiagramPoint
  to: DiagramPoint
  axis: DiagramAxis
  direction: DiagramDirection
  length: int
}

export interface DiagramLane {
  axis: DiagramAxis
  coordinate: int
}

export interface DiagramSpan {
  start: int
  end: int
}

const DIRECTION_AXIS = {
  left: "x",
  right: "x",
  up: "y",
  down: "y",
} as const satisfies Record<DiagramDirection, DiagramAxis>

const DIRECTION_SIGN = {
  left: -1,
  right: 1,
  up: -1,
  down: 1,
} as const satisfies Record<DiagramDirection, -1 | 1>

const DIRECTION_SIDE = {
  left: "left",
  right: "right",
  up: "top",
  down: "bottom",
} as const satisfies Record<DiagramDirection, DiagramSide>

const OPPOSITE_SIDE = {
  left: "right",
  right: "left",
  top: "bottom",
  bottom: "top",
} as const satisfies Record<DiagramSide, DiagramSide>

/** @ensures Object.is(result.x, x) && Object.is(result.y, y) */
export function point(x: int, y: int): DiagramPoint {
  return { x, y }
}

/**
 * @requires Math.abs(left) <= 1000000000 && Math.abs(top) <= 1000000000
 * @requires 1 <= width && width <= 1000000 && 1 <= height && height <= 1000000
 * @ensures keepsRect: result.left === left && result.top === top && result.width === width && result.height === height
 * @ensures centerIsInside: left <= result.centerX && result.centerX < left + width && top <= result.centerY && result.centerY < top + height
 * @ensures sameSpaceOnBothSides: result.centerX - left - (left + width - 1 - result.centerX) >= 0 && result.centerX - left - (left + width - 1 - result.centerX) <= 1
 * @ensures sameSpaceAboveAndBelow: result.centerY - top - (top + height - 1 - result.centerY) >= 0 && result.centerY - top - (top + height - 1 - result.centerY) <= 1
 */
export function diagramBoundsFromRect(left: int, top: int, width: int, height: int): DiagramBounds {
  return {
    left,
    top,
    width,
    height,
    centerX: left + Math.floor(width / 2),
    centerY: top + Math.floor(height / 2),
  }
}

/**
 * @requires Math.abs(bounds.left) <= 1000000000 && Math.abs(bounds.top) <= 1000000000 && Math.abs(bounds.centerX) <= 1000000000 && Math.abs(bounds.centerY) <= 1000000000 && Math.abs(dx) <= 1000000000 && Math.abs(dy) <= 1000000000
 * @ensures bounds.left === old(bounds.left) + dx && bounds.top === old(bounds.top) + dy
 * @ensures bounds.centerX === old(bounds.centerX) + dx && bounds.centerY === old(bounds.centerY) + dy
 * @ensures sameSize: Object.is(bounds.width, old(bounds.width)) && Object.is(bounds.height, old(bounds.height))
 */
export function translateDiagramBounds(bounds: DiagramBounds, dx: int, dy: int): void {
  bounds.left += dx
  bounds.top += dy
  bounds.centerX += dx
  bounds.centerY += dy
}

export function diagramBoundsFromBounds(bounds: readonly DiagramBounds[]): DiagramBounds | undefined {
  if (bounds.length === 0) return undefined
  const left = Math.min(...bounds.map((bound) => bound.left))
  const top = Math.min(...bounds.map((bound) => bound.top))
  const right = Math.max(...bounds.map((bound) => bound.left + bound.width))
  const bottom = Math.max(...bounds.map((bound) => bound.top + bound.height))
  return diagramBoundsFromRect(left, top, right - left, bottom - top)
}

export function diagramBoundsFromPoints(points: readonly DiagramPoint[]): DiagramBounds | undefined {
  if (points.length === 0) return undefined
  const left = Math.min(...points.map((point) => point.x))
  const top = Math.min(...points.map((point) => point.y))
  const right = Math.max(...points.map((point) => point.x))
  const bottom = Math.max(...points.map((point) => point.y))
  return diagramBoundsFromRect(left, top, right - left + 1, bottom - top + 1)
}

/** @ensures implies(axis === "x", Object.is(result, point.x)) && implies(axis === "y", Object.is(result, point.y)) */
export function coordinate(point: DiagramPoint, axis: DiagramAxis): int {
  return axis === "x" ? point.x : point.y
}

/**
 * @ensures implies(axis === "x", Object.is(result.x, value) && Object.is(result.y, point.y))
 * @ensures implies(axis === "y", Object.is(result.y, value) && Object.is(result.x, point.x))
 */
export function withCoordinate(point: DiagramPoint, axis: DiagramAxis, value: int): DiagramPoint {
  return axis === "x" ? { x: value, y: point.y } : { x: point.x, y: value }
}

/**
 * @requires Math.abs(point.x) <= 1000000 && Math.abs(point.y) <= 1000000 && Math.abs(distance) <= 1000000
 * @ensures horizontal: implies(direction === "left" || direction === "right", result.y === point.y)
 * @ensures vertical: implies(direction === "up" || direction === "down", result.x === point.x)
 * @ensures implies(direction === "left" && distance >= 0, result.x <= point.x) && implies(direction === "right" && distance >= 0, result.x >= point.x)
 * @ensures implies(direction === "up" && distance >= 0, result.y <= point.y) && implies(direction === "down" && distance >= 0, result.y >= point.y)
 */
export function shiftPoint(point: DiagramPoint, direction: DiagramDirection, distance: int = 1): DiagramPoint {
  switch (direction) {
    case "left":
      return { x: point.x - distance, y: point.y }
    case "right":
      return { x: point.x + distance, y: point.y }
    case "up":
      return { x: point.x, y: point.y - distance }
    case "down":
      return { x: point.x, y: point.y + distance }
  }
}

/**
 * @ensures atLeastMin: result.x >= min.x && result.y >= min.y
 * @ensures keepsInside: implies(point.x >= min.x, result.x === point.x) && implies(point.y >= min.y, result.y === point.y)
 * @ensures implies(point.x < min.x, result.x === min.x) && implies(point.y < min.y, result.y === min.y)
 */
export function clampPoint(point: DiagramPoint, min: DiagramPoint = { x: 0, y: 0 }): DiagramPoint {
  return { x: Math.max(min.x, point.x), y: Math.max(min.y, point.y) }
}

/** @ensures result === (left.x === right.x && left.y === right.y) */
export function samePoint(left: DiagramPoint, right: DiagramPoint): boolean {
  return left.x === right.x && left.y === right.y
}

/** @ensures (result === "x") === (direction === "left" || direction === "right") */
export function directionAxis(direction: DiagramDirection): DiagramAxis {
  return DIRECTION_AXIS[direction]
}

/**
 * @ensures implies(direction === "right" || direction === "down", result === 1) && implies(direction === "left" || direction === "up", result === -1)
 * @ensures (result === 1) === (direction === "right" || direction === "down")
 * @ensures result === 1 || result === -1
 */
export function directionSign(direction: DiagramDirection): -1 | 1 {
  return DIRECTION_SIGN[direction]
}

/**
 * @ensures implies(direction === "left", result === "left") && implies(direction === "right", result === "right")
 * @ensures implies(direction === "up", result === "top") && implies(direction === "down", result === "bottom")
 */
export function sideForDirection(direction: DiagramDirection): DiagramSide {
  return DIRECTION_SIDE[direction]
}

/**
 * @ensures (result === "left") === (side === "right") && (result === "right") === (side === "left")
 * @ensures (result === "top") === (side === "bottom") && (result === "bottom") === (side === "top")
 */
export function oppositeSide(side: DiagramSide): DiagramSide {
  return OPPOSITE_SIDE[side]
}

/**
 * @ensures (result === "right") === (from.y === to.y && to.x > from.x)
 * @ensures (result === "left") === (from.y === to.y && to.x < from.x)
 * @ensures (result === "down") === (from.x === to.x && to.y > from.y)
 * @ensures (result === "up") === (from.x === to.x && to.y < from.y)
 * @ensures noDirection: (result === undefined) === ((from.x === to.x) === (from.y === to.y))
 */
export function directionBetween(from: DiagramPoint, to: DiagramPoint): DiagramDirection | undefined {
  if (from.y === to.y) {
    if (to.x > from.x) return "right"
    if (to.x < from.x) return "left"
  }
  if (from.x === to.x) {
    if (to.y > from.y) return "down"
    if (to.y < from.y) return "up"
  }
  return undefined
}

/** @ensures Object.is(result.x, bounds.centerX) && Object.is(result.y, bounds.centerY) */
export function boundsCenter(bounds: DiagramBounds): DiagramPoint {
  return point(bounds.centerX, bounds.centerY)
}

/**
 * @requires Math.abs(bounds.left) <= 1000000 && Math.abs(bounds.top) <= 1000000
 * @requires 1 <= bounds.width && bounds.width <= 1000000 && 1 <= bounds.height && bounds.height <= 1000000
 * @ensures onTheMiddle: implies(side === "left" || side === "right", result.y === bounds.centerY) && implies(side === "top" || side === "bottom", result.x === bounds.centerX)
 * @ensures borderIsPartOfTheBox: implies(surface === "border" && (side === "left" || side === "right"), result.x >= bounds.left && result.x <= bounds.left + bounds.width - 1)
 * @ensures outsideIsOneCellAway: implies(surface === "outside" && side === "left", result.x === bounds.left - 1) && implies(surface === "outside" && side === "right", result.x - 1 === bounds.left + bounds.width - 1)
 * @ensures implies(surface === "outside" && side === "top", result.y === bounds.top - 1) && implies(surface === "outside" && side === "bottom", result.y - 1 === bounds.top + bounds.height - 1)
 * @ensures implies(surface === "border" && side === "top", result.y === bounds.top) && implies(surface === "border" && side === "bottom", result.y === bounds.top + bounds.height - 1)
 * @ensures implies(surface === "border" && side === "left", result.x === bounds.left) && implies(surface === "border" && side === "right", result.x === bounds.left + bounds.width - 1)
 */
export function boundsSidePoint(
  bounds: DiagramBounds,
  side: DiagramSide,
  surface: "border" | "outside" = "outside",
): DiagramPoint {
  switch (side) {
    case "left":
      return point(bounds.left - (surface === "outside" ? 1 : 0), bounds.centerY)
    case "right":
      return point(bounds.left + bounds.width - (surface === "outside" ? 0 : 1), bounds.centerY)
    case "top":
      return point(bounds.centerX, bounds.top - (surface === "outside" ? 1 : 0))
    case "bottom":
      return point(bounds.centerX, bounds.top + bounds.height - (surface === "outside" ? 0 : 1))
  }
}

/** @ensures implies(axis === "x", Object.is(result, bounds.centerX)) && implies(axis === "y", Object.is(result, bounds.centerY)) */
export function centerCoordinate(bounds: DiagramBounds, axis: DiagramAxis): int {
  return axis === "x" ? bounds.centerX : bounds.centerY
}

/**
 * @requires Math.abs(source) <= 1000000000 && Math.abs(target) <= 1000000000
 * @ensures oneOfBoth: result === source || result === target
 * @ensures snapsWhenClose: implies(Math.abs(source - target) <= tolerance, result === target)
 * @ensures staysWhenFar: implies(Math.abs(source - target) > tolerance, result === source)
 */
export function snapCoordinate(source: int, target: int, tolerance: int): int {
  return Math.abs(source - target) <= tolerance ? target : source
}

/**
 * @requires points.every((p) => Math.abs(p.x) <= 1000000000 && Math.abs(p.y) <= 1000000000)
 * @ensures result.length <= points.length && (result.length === 0) === (points.length === 0)
 */
export function pathThrough(points: readonly DiagramPoint[]): DiagramPoint[] {
  const path: DiagramPoint[] = []
  for (const next of points) {
    if (!path.length || !samePoint(path[path.length - 1]!, next)) path.push({ x: next.x, y: next.y })
  }
  return path
}

/** @ensures result.axis === axis && Object.is(result.coordinate, coordinate) */
export function lane(axis: DiagramAxis, coordinate: int): DiagramLane {
  return { axis, coordinate }
}

/**
 * @requires Math.abs(start.x) <= 1000000 && Math.abs(start.y) <= 1000000 && Math.abs(end.x) <= 1000000 && Math.abs(end.y) <= 1000000 && Math.abs(routeLane.coordinate) <= 1000000
 * @ensures result.length >= 1 && result.length <= 4
 */
export function pathViaLane(start: DiagramPoint, routeLane: DiagramLane, end: DiagramPoint): DiagramPoint[] {
  const enter = withCoordinate(start, routeLane.axis, routeLane.coordinate)
  const leave = withCoordinate(end, routeLane.axis, routeLane.coordinate)
  return pathThrough([start, enter, leave, end])
}

/**
 * @requires Math.abs(start.x) <= 1000000000 && Math.abs(start.y) <= 1000000000 && Math.abs(end.x) <= 1000000000 && Math.abs(end.y) <= 1000000000
 * @ensures (result === "x") === (Math.abs(end.x - start.x) >= Math.abs(end.y - start.y))
 */
function dominantAxis(start: DiagramPoint, end: DiagramPoint): DiagramAxis {
  return Math.abs(end.x - start.x) >= Math.abs(end.y - start.y) ? "x" : "y"
}

/**
 * @requires Math.abs(start.x) <= 1000000 && Math.abs(start.y) <= 1000000 && Math.abs(end.x) <= 1000000 && Math.abs(end.y) <= 1000000
 * @requires 1 <= terminalClearance && terminalClearance <= 1000000
 * @ensures beforeTheEndRight: implies(axis === "x" && end.x > start.x, result >= start.x && result < end.x && end.x - result <= terminalClearance)
 * @ensures beforeTheEndLeft: implies(axis === "x" && end.x < start.x, result <= start.x && result > end.x && result - end.x <= terminalClearance)
 * @ensures beforeTheEndDown: implies(axis === "y" && end.y > start.y, result >= start.y && result < end.y && end.y - result <= terminalClearance)
 * @ensures beforeTheEndUp: implies(axis === "y" && end.y < start.y, result <= start.y && result > end.y && result - end.y <= terminalClearance)
 * @ensures implies(axis === "x" && end.x === start.x, result === end.x) && implies(axis === "y" && end.y === start.y, result === end.y)
 */
function terminalLane(start: DiagramPoint, end: DiagramPoint, axis: DiagramAxis, terminalClearance: int): int {
  const startCoordinate = coordinate(start, axis)
  const endCoordinate = coordinate(end, axis)
  const delta = endCoordinate - startCoordinate
  const sign = Math.sign(delta)
  if (sign === 0) return endCoordinate
  return endCoordinate - sign * Math.min(terminalClearance, Math.max(1, Math.abs(delta) - 1))
}

/**
 * @requires Math.abs(start.x) <= 1000000 && Math.abs(start.y) <= 1000000 && Math.abs(end.x) <= 1000000 && Math.abs(end.y) <= 1000000
 * @requires options.terminalClearance === undefined || (1 <= options.terminalClearance && options.terminalClearance <= 1000000)
 * @ensures result.length >= 1 && result.length <= 4
 */
export function orthogonalPath(
  start: DiagramPoint,
  end: DiagramPoint,
  options: { preferredAxis?: DiagramAxis; terminalClearance?: int } = {},
): DiagramPoint[] {
  if (start.x === end.x || start.y === end.y) return pathThrough([start, end])

  const laneAxis = options.preferredAxis ?? dominantAxis(start, end)
  const routeLane = lane(laneAxis, terminalLane(start, end, laneAxis, options.terminalClearance ?? 4))
  return pathViaLane(start, routeLane, end)
}

/**
 * @requires Math.abs(from.x) <= 1000000000 && Math.abs(from.y) <= 1000000000 && Math.abs(to.x) <= 1000000000 && Math.abs(to.y) <= 1000000000
 * @ensures (result === undefined) === ((from.x === to.x) === (from.y === to.y))
 * @ensures result === undefined || result.length >= 0
 * @ensures result === undefined || (result.axis === "x") === (from.y === to.y)
 */
export function segmentBetween(from: DiagramPoint, to: DiagramPoint): DiagramSegment | undefined {
  const direction = directionBetween(from, to)
  if (!direction) return undefined
  return {
    from,
    to,
    axis: directionAxis(direction),
    direction,
    length: Math.abs(coordinate(to, directionAxis(direction)) - coordinate(from, directionAxis(direction))),
  }
}

export function walkOrthogonalSegment(
  from: DiagramPoint,
  to: DiagramPoint,
  includeStart: boolean,
  visit: (point: DiagramPoint) => boolean | void,
): void {
  const direction = directionBetween(from, to)
  if (!direction) return

  const dx = direction === "right" ? 1 : direction === "left" ? -1 : 0
  const dy = direction === "down" ? 1 : direction === "up" ? -1 : 0
  let cursor = includeStart ? from : point(from.x + dx, from.y + dy)

  while (!samePoint(cursor, to)) {
    if (visit(cursor) === false) return
    cursor = point(cursor.x + dx, cursor.y + dy)
  }
}

export function orthogonalPathPoints(points: readonly DiagramPoint[]): DiagramPoint[] {
  const path: DiagramPoint[] = []
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1]!
    const to = points[index]!
    const direction = directionBetween(from, to)
    if (!direction) continue

    const dx = direction === "right" ? 1 : direction === "left" ? -1 : 0
    const dy = direction === "down" ? 1 : direction === "up" ? -1 : 0
    let cursor = path.length === 0 ? point(from.x, from.y) : point(from.x + dx, from.y + dy)
    while (true) {
      path.push(cursor)
      if (samePoint(cursor, to)) break
      cursor = point(cursor.x + dx, cursor.y + dy)
    }
  }
  return path
}

/**
 * @ensures result.start <= result.end
 * @ensures sameEnds: (Object.is(result.start, left) && Object.is(result.end, right)) || (Object.is(result.start, right) && Object.is(result.end, left))
 */
export function orderedSpan(left: int, right: int): DiagramSpan {
  return left <= right ? { start: left, end: right } : { start: right, end: left }
}

/**
 * @ensures result.start <= result.end
 * @ensures implies(segment.axis === "x", (result.start === segment.from.x && result.end === segment.to.x) || (result.start === segment.to.x && result.end === segment.from.x))
 * @ensures implies(segment.axis === "y", (result.start === segment.from.y && result.end === segment.to.y) || (result.start === segment.to.y && result.end === segment.from.y))
 */
export function segmentSpan(segment: DiagramSegment): DiagramSpan {
  return orderedSpan(coordinate(segment.from, segment.axis), coordinate(segment.to, segment.axis))
}

/**
 * @ensures implies(segment.axis === "x", Object.is(result.x, coordinateValue) && Object.is(result.y, segment.from.y))
 * @ensures implies(segment.axis === "y", Object.is(result.y, coordinateValue) && Object.is(result.x, segment.from.x))
 */
export function pointOnSegment(segment: DiagramSegment, coordinateValue: int): DiagramPoint {
  return withCoordinate(segment.from, segment.axis, coordinateValue)
}

/**
 * @requires Math.abs(span.start) <= 1000000 && Math.abs(span.end) <= 1000000 && Math.abs(amount) <= 1000000
 * @ensures result.start - span.start === amount && span.end - result.end === amount
 */
export function insetSpan(span: DiagramSpan, amount: int): DiagramSpan {
  return { start: span.start + amount, end: span.end - amount }
}

/**
 * @requires Math.abs(span.start) <= 1000000 && Math.abs(span.end) <= 1000000
 * @ensures neverNegative: result >= 0
 * @ensures countsBothEnds: implies(span.start <= span.end, span.start + result - 1 === span.end)
 * @ensures emptySpan: implies(span.start > span.end, result === 0)
 */
export function spanCapacity(span: DiagramSpan): int {
  return Math.max(0, span.end - span.start + 1)
}

/**
 * @requires Math.abs(span.start) <= 1000000 && Math.abs(span.end) <= 1000000 && span.start <= span.end
 * @requires 0 <= width && width <= 1000000
 * @ensures fits: implies(width <= span.end - span.start + 1, result >= span.start && result + width - 1 <= span.end)
 * @ensures sameSpaceOnBothSides: (span.end - (result + width - 1)) - (result - span.start) >= 0 && (span.end - (result + width - 1)) - (result - span.start) <= 1
 */
export function centeredSpanStart(span: DiagramSpan, width: int): int {
  return span.start + Math.floor((spanCapacity(span) - width) / 2)
}

/**
 * @requires Math.abs(span.start) <= 1000000 && Math.abs(span.end) <= 1000000 && span.start <= span.end
 * @ensures span.start <= result && result <= span.end
 * @ensures (result - span.start) - (span.end - result) >= 0 && (result - span.start) - (span.end - result) <= 1
 */
export function midpoint(span: DiagramSpan): int {
  return Math.round((span.start + span.end) / 2)
}

/**
 * @requires Math.abs(origin) <= 1000000 && Math.abs(distance) <= 1000000
 * @ensures implies(direction === "right" || direction === "down", result - origin === distance)
 * @ensures implies(direction === "left" || direction === "up", origin - result === distance)
 */
export function advanceCoordinate(origin: int, direction: DiagramDirection, distance: int): int {
  return directionSign(direction) === 1 ? origin + distance : origin - distance
}

export function beforeNearestCoordinate(
  points: readonly DiagramPoint[],
  axis: DiagramAxis,
  direction: DiagramDirection,
  clearance: number,
): number {
  const coordinates = points.map((point) => coordinate(point, axis))
  const nearest = directionSign(direction) > 0 ? Math.min(...coordinates) : Math.max(...coordinates)
  return advanceCoordinate(nearest, direction, -clearance)
}

export function afterFarthestCoordinate(
  points: readonly DiagramPoint[],
  axis: DiagramAxis,
  direction: DiagramDirection,
  clearance: number,
): number {
  const coordinates = points.map((point) => coordinate(point, axis))
  const farthest = directionSign(direction) > 0 ? Math.max(...coordinates) : Math.min(...coordinates)
  return advanceCoordinate(farthest, direction, clearance)
}

/**
 * @ensures notPast: implies(direction === "right" || direction === "down", result <= boundary) && implies(direction === "left" || direction === "up", result >= boundary)
 * @ensures result === preferred || result === boundary
 * @ensures implies((direction === "right" || direction === "down") && preferred <= boundary, result === preferred) && implies((direction === "left" || direction === "up") && preferred >= boundary, result === preferred)
 */
export function keepBefore(preferred: int, boundary: int, direction: DiagramDirection): int {
  return directionSign(direction) > 0 ? Math.min(preferred, boundary) : Math.max(preferred, boundary)
}

/**
 * @ensures notBefore: implies(direction === "right" || direction === "down", result >= boundary) && implies(direction === "left" || direction === "up", result <= boundary)
 * @ensures result === preferred || result === boundary
 * @ensures implies((direction === "right" || direction === "down") && preferred >= boundary, result === preferred) && implies((direction === "left" || direction === "up") && preferred <= boundary, result === preferred)
 */
export function keepAfter(preferred: int, boundary: int, direction: DiagramDirection): int {
  return directionSign(direction) > 0 ? Math.max(preferred, boundary) : Math.min(preferred, boundary)
}
