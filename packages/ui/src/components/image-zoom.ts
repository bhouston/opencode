/**
 * Zoom and pan math for a fitted image inside a clipping viewport.
 *
 * `scale` is relative to the fitted size, so 1 is "fit". `x` and `y` offset the image center from the viewport
 * center in screen pixels, and anchors use the same viewport-center coordinates.
 */
export type ZoomView = { scale: number; x: number; y: number }

export type ZoomBounds = {
  /** The image's fitted size, before any zoom. */
  width: number
  height: number
  viewportWidth: number
  viewportHeight: number
  maxScale: number
}

export type ZoomPoint = { x: number; y: number }

/** Upper zoom limit, relative to the image's natural pixel size. */
const MAX_NATURAL_ZOOM = 8

export const FIT_VIEW: ZoomView = { scale: 1, x: 0, y: 0 }

/**
 * The largest fitted-relative scale, given how far the fitted image is shrunk from its natural size.
 * @ensures implies(Number.isFinite(fitRatio) && fitRatio > 0, result >= 1)
 * @ensures implies(fitRatio === 1, result === 8)
 */
export function maxScale(fitRatio: number) {
  return Math.max(1, MAX_NATURAL_ZOOM / fitRatio)
}

/** Scales the view while the image point under `anchor` stays where it is on screen. */
export function zoomAt(view: ZoomView, scale: number, anchor: ZoomPoint, bounds: ZoomBounds): ZoomView {
  const next = clamp(scale, 1, bounds.maxScale)
  const ratio = next / view.scale

  return clampView(
    { scale: next, x: anchor.x - (anchor.x - view.x) * ratio, y: anchor.y - (anchor.y - view.y) * ratio },
    bounds,
  )
}

export function panBy(view: ZoomView, delta: ZoomPoint, bounds: ZoomBounds): ZoomView {
  return clampView({ scale: view.scale, x: view.x + delta.x, y: view.y + delta.y }, bounds)
}

/**
 * Keeps the zoomed image covering the viewport on each axis it overflows, and centered on each axis it fits.
 * @ensures implies(Number.isFinite(view.x) && Number.isFinite(bounds.width) && Number.isFinite(bounds.viewportWidth) && view.scale === 1 && bounds.width <= bounds.viewportWidth, result.x === 0)
 * @ensures implies(Number.isFinite(view.y) && Number.isFinite(bounds.height) && Number.isFinite(bounds.viewportHeight) && view.scale === 1 && bounds.height <= bounds.viewportHeight, result.y === 0)
 */
export function clampView(view: ZoomView, bounds: ZoomBounds): ZoomView {
  return {
    scale: view.scale,
    x: clampAxis(view.x, bounds.width * view.scale, bounds.viewportWidth),
    y: clampAxis(view.y, bounds.height * view.scale, bounds.viewportHeight),
  }
}

/**
 * The double-click target: 100% for a downscaled image, or twice the fitted size when 100% is barely larger.
 * @ensures implies(Number.isFinite(fitRatio) && fitRatio > 0, result >= 1.5)
 * @ensures implies(fitRatio === 1, result === 2)
 */
export function detailScale(fitRatio: number) {
  const actual = 1 / fitRatio

  return actual >= 1.5 ? actual : 2
}

/**
 * The `object-view-box` that shows the view at `scale`, `x` and `y` of media fitted at `size`, for media that must zoom
 * inside its own box, such as a video under its controls. The inset is in the media's natural pixels. It takes the view
 * as numbers, so painting a frame of a glide allocates nothing but the string.
 */
export function viewBox(
  scale: number,
  x: number,
  y: number,
  size: { width: number; height: number },
  natural: { width: number; height: number },
) {
  if (scale <= 1) return "none"

  const top = px(edge(y, size.height, scale) * natural.height)
  const right = px(edge(-x, size.width, scale) * natural.width)
  const bottom = px(edge(-y, size.height, scale) * natural.height)
  const left = px(edge(x, size.width, scale) * natural.width)

  return `inset(${top} ${right} ${bottom} ${left})`
}

/** The zoom factor for one wheel event, bounded so a coarse mouse-wheel notch is a step rather than a jump. */
export function wheelZoomFactor(deltaY: number) {
  return Math.exp(-clamp(deltaY, -30, 30) / 100)
}

/**
 * The zoom a Cmd/Ctrl shortcut asks for, from the key it is pressed with.
 * @ensures implies(key === "=" || key === "+", result === "in")
 * @ensures implies(key === "-" || key === "_", result === "out")
 * @ensures implies(key === "0", result === "fit")
 * @ensures implies(key !== "=" && key !== "+" && key !== "-" && key !== "_" && key !== "0", result === undefined)
 */
export function zoomShortcut(key: string) {
  if (key === "=" || key === "+") return "in"

  if (key === "-" || key === "_") return "out"

  if (key === "0") return "fit"
}

/** A wheel event's delta in pixels, whether it counts in pixels, lines or pages. */
export function wheelPixels(event: WheelEvent, delta: number) {
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return delta * 16

  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return delta * window.innerHeight

  return delta
}

/**
 * Keeps one axis of a zoomed image of `size` covering a `viewport` it overflows, and centered in one it fits.
 * @ensures implies(Number.isFinite(offset) && Number.isFinite(size) && Number.isFinite(viewport) && size <= viewport, result === 0)
 */
export function clampAxis(offset: number, size: number, viewport: number) {
  const limit = Math.max(0, (size - viewport) / 2)

  // Adding zero turns -0 into 0.
  return clamp(offset, -limit, limit) + 0
}

/**
 * At fitted scale, a centered image has no inset.
 * @ensures implies(offset === 0 && fitted !== 0 && Number.isFinite(fitted) && scale === 1, result === 0)
 */
function edge(offset: number, fitted: number, scale: number) {
  return 0.5 - 0.5 / scale - offset / (scale * fitted)
}

function px(value: number) {
  return `${Math.max(0, Math.round(value * 100) / 100)}px`
}

/**
 * Constrains a finite value to ordered finite bounds.
 * @ensures implies(Number.isFinite(value) && Number.isFinite(min) && Number.isFinite(max) && min <= max, result >= min && result <= max)
 * @ensures implies(Number.isFinite(value) && Number.isFinite(min) && Number.isFinite(max) && min <= value && value <= max, result === value)
 */
function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}
