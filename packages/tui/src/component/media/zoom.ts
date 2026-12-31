export type Size = Readonly<{ width: number; height: number }>
type Point = Readonly<{ x: number; y: number }>
type Region = Readonly<{ left: number; top: number; width: number; height: number }>

/** The source shown in a stage of cells, each `cellAspect` times taller than wide. */
type ZoomGeometry = Readonly<{ source: Size; stage: Size; cellAspect: number }>

/** Zoom 1 fits the whole source in the stage; `x` and `y` are the source pixel at the center of the view. */
export type ZoomView = Readonly<{ zoom: number; x: number; y: number }>

/** `crop` is whole source pixels inside the source; `rect` the cells it covers; `scale` columns per source pixel. */
type ZoomLayout = Readonly<{ view: ZoomView; crop: Region; rect: Region; scale: number }>

const MAX_ZOOM = 32

/**
 * Starts fitted and centered on the source.
 * @ensures result.zoom === 1
 * @ensures Object.is(result.x, source.width / 2) && Object.is(result.y, source.height / 2)
 */
export function initialView(source: Size): ZoomView {
  return { zoom: 1, x: source.width / 2, y: source.height / 2 }
}

/**
 * Where the view lands: the zoom clamped, the center moved so the crop stays inside the source, the crop in whole
 * pixels, and the cells it fills. Zooming past the fitted size first grows the image to fill the stage, then crops it.
 * @ensures implies(Number.isFinite(view.zoom), result.view.zoom >= 1 && result.view.zoom <= 32)
 */
export function layoutView(geometry: ZoomGeometry, view: ZoomView): ZoomLayout {
  const source = geometry.source
  const zoom = clamp(view.zoom, 1, MAX_ZOOM)
  const scale = fitScale(geometry) * zoom
  // The source pixels the stage shows: all of the source until it outgrows the stage.
  const exact = {
    width: Math.min(source.width, geometry.stage.width / scale),
    height: Math.min(source.height, (geometry.stage.height * geometry.cellAspect) / scale),
  }
  const x = clamp(view.x, exact.width / 2, source.width - exact.width / 2)
  const y = clamp(view.y, exact.height / 2, source.height - exact.height / 2)
  const width = clamp(Math.round(exact.width), 1, source.width)
  const height = clamp(Math.round(exact.height), 1, source.height)
  const crop = {
    left: clamp(Math.round(x - width / 2), 0, source.width - width),
    top: clamp(Math.round(y - height / 2), 0, source.height - height),
    width,
    height,
  }
  const rect = fittedRect(geometry.stage, crop, geometry.cellAspect)
  return { view: { zoom, x, y }, crop, rect, scale }
}

/** Multiplies the zoom, keeping the source pixel under `point` (stage cells, default its center) where it is. */
export function zoomAt(geometry: ZoomGeometry, view: ZoomView, factor: number, point?: Point): ZoomView {
  const current = layoutView(geometry, view)
  const pointer = point ?? { x: geometry.stage.width / 2, y: geometry.stage.height / 2 }
  const anchor = sourcePoint(current, pointer, geometry.source)
  // Steps of different sizes, as the keys and the wheel take, multiply back to 1 only within rounding, which would
  // leave the view a hair off the fit.
  const product = current.view.zoom * factor
  const zoom = clamp(Math.abs(product - 1) < 1e-9 ? 1 : product, 1, MAX_ZOOM)
  const scale = fitScale(geometry) * zoom
  // The view's center is drawn at the stage's center, so the anchor sits as far from it as the pointer.
  const x = anchor.x - (pointer.x + 0.5 - geometry.stage.width / 2) / scale
  const y = anchor.y - ((pointer.y + 0.5 - geometry.stage.height / 2) * geometry.cellAspect) / scale
  return layoutView(geometry, { zoom, x, y }).view
}

/** Moves the image by whole cells, as dragging it does: a positive `dx` shows more of its left side. */
export function panBy(geometry: ZoomGeometry, view: ZoomView, dx: number, dy: number): ZoomView {
  const current = layoutView(geometry, view)
  const x = current.view.x - dx / current.scale
  const y = current.view.y - (dy * geometry.cellAspect) / current.scale
  return layoutView(geometry, { zoom: current.view.zoom, x, y }).view
}

/**
 * The zoom at which the source covers the whole stage.
 * @ensures implies(geometry.source.width === 1 && geometry.source.height === 1 && geometry.stage.width === 1 && geometry.stage.height === 1 && geometry.cellAspect === 1, result === 1)
 * @ensures implies(geometry.source.width >= 1 && geometry.source.width <= 1000000 && geometry.source.height >= 1 && geometry.source.height <= 1000000 && geometry.stage.width >= 1 && geometry.stage.width <= 1000000 && geometry.stage.height >= 1 && geometry.stage.height <= 1000000 && geometry.cellAspect >= 1 && geometry.cellAspect <= 1000000, result >= 1 && result <= 32)
 */
export function fillZoom(geometry: ZoomGeometry) {
  const columns = geometry.stage.width / geometry.source.width
  const rows = (geometry.stage.height * geometry.cellAspect) / geometry.source.height
  return clamp(Math.max(columns, rows) / Math.min(columns, rows), 1, MAX_ZOOM)
}

/**
 * The zoom that shows one source pixel per terminal pixel, given the pixels in a cell's width.
 * @ensures implies(geometry.source.width === 1 && geometry.source.height === 1 && geometry.stage.width === 1 && geometry.stage.height === 1 && geometry.cellAspect === 1 && cellPixels === 1, result === 1)
 */
export function actualZoom(geometry: ZoomGeometry, cellPixels: number) {
  return clamp(1 / cellPixels / fitScale(geometry), 1, MAX_ZOOM)
}

/** The source pixel drawn at a stage cell, clamped into the source. */
export function sourcePoint(layout: ZoomLayout, point: Point, source: Size): Point {
  const rect = layout.rect
  const crop = layout.crop
  return {
    x: clamp(crop.left + ((point.x + 0.5 - rect.left) / rect.width) * crop.width, 0, source.width),
    y: clamp(crop.top + ((point.y + 0.5 - rect.top) / rect.height) * crop.height, 0, source.height),
  }
}

/**
 * The cells a source region of this size takes in the stage, as OpenTUI's `fit="fit"` sizes and centers it.
 * @ensures implies(stage.width === 1 && stage.height === 1 && region.width === 1 && region.height === 1 && cellAspect === 1, result.width === 1 && result.height === 1 && result.left === 0 && result.top === 0)
 */
function fittedRect(stage: Size, region: Size, cellAspect: number): Region {
  const aspect = (region.width / region.height) * cellAspect
  const rows = Math.min(stage.width / aspect, stage.height)
  const width = Math.max(1, Math.round(aspect * rows))
  const height = Math.max(1, Math.round(rows))
  return { left: Math.floor((stage.width - width) / 2), top: Math.floor((stage.height - height) / 2), width, height }
}

/**
 * Columns per source pixel at zoom 1.
 * @ensures implies(geometry.source.width === 1 && geometry.source.height === 1 && geometry.stage.width === 1 && geometry.stage.height === 1 && geometry.cellAspect === 1, result === 1)
 */
function fitScale(geometry: ZoomGeometry) {
  return Math.min(
    geometry.stage.width / geometry.source.width,
    (geometry.stage.height * geometry.cellAspect) / geometry.source.height,
  )
}

/**
 * Constrains a finite value to ordered finite bounds.
 * @ensures implies(Number.isFinite(value) && Number.isFinite(min) && Number.isFinite(max) && min <= max, result >= min && result <= max)
 * @ensures implies(Number.isFinite(value) && Number.isFinite(min) && Number.isFinite(max) && min <= value && value <= max, result === value)
 */
function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
