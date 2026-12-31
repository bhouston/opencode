import { findCounterexample } from '@verifyscript/core'
import { goWindowName, servedByConsole, usageLevel } from './packages/tui/src/util/usage-limits.ts'

const { serializeSessionMention } = await import('./packages/util/src/session-mention.ts')
const mentionFailure = findCounterexample(
  (integer) => ({ mention: { id: 'ses_' + Array.from({ length: integer(0, 32) }, () => String.fromCharCode(integer(32, 126))).join('') } }),
  ({ mention }) => serializeSessionMention(mention) === '@session:' + mention.id,
  { numRuns: 5000 },
)
if (mentionFailure) throw new Error(JSON.stringify(mentionFailure))
console.log('serializeSessionMention: no counterexample in 5000 generated inputs')

const { render } = await import('./packages/core/src/session/background-result.ts')
const { key } = await import('./packages/core/src/integration/connection.ts')
const strings = ['', 'id', 'line\nvalue', '<>&', 'é', 'credential:']
const resultFailure = findCounterexample(
  (integer) => ({ attributes: strings[integer(0, strings.length - 1)], body: strings[integer(0, strings.length - 1)] }),
  ({ attributes, body }) => render(attributes, body) === '<background-result ' + attributes + '>\n' + body + '\n</background-result>',
  { numRuns: 5000 },
)
if (resultFailure) throw new Error(JSON.stringify(resultFailure))
console.log('render: no counterexample in 5000 generated inputs')
const keyFailure = findCounterexample(
  (integer) => ({ connection: [undefined, { type: 'credential', id: strings[integer(0, strings.length - 1)] }, { type: 'env', name: strings[integer(0, strings.length - 1)] }][integer(0, 2)] }),
  ({ connection }) => {
    const result = key(connection)
    return (connection !== undefined || result === undefined) &&
      (connection === undefined || connection.type !== 'credential' || result === 'credential:' + connection.id) &&
      (connection === undefined || connection.type !== 'env' || result === 'env:' + connection.name)
  },
  { numRuns: 5000 },
)
if (keyFailure) throw new Error(JSON.stringify(keyFailure))
console.log('key: no counterexample in 5000 generated inputs')

const { fix, dir, clearCookie, label, tag, LOCALES } = await import('./packages/locale/src/index.ts')
const localeFailure = findCounterexample(
  (integer) => ({ pathname: strings[integer(0, strings.length - 1)], locale: LOCALES[integer(0, LOCALES.length - 1)] }),
  ({ pathname, locale }) => {
    const fixed = fix(pathname)
    return fixed.startsWith('/') && (!pathname.startsWith('/') || fixed === pathname) &&
      (pathname.startsWith('/') || fixed === '/' + pathname) &&
      (locale !== 'ar' || dir(locale) === 'rtl') && (locale === 'ar' || dir(locale) === 'ltr') &&
      clearCookie() === 'oc_locale=; Path=/; Max-Age=0; SameSite=Lax' &&
      label(locale).length > 0 && (locale !== 'en' || label(locale) === 'English') &&
      tag(locale).length > 0 && (locale !== 'en' || tag(locale) === 'en') && (locale !== 'zht' || tag(locale) === 'zh-Hant')
  },
  { numRuns: 5000 },
)
if (localeFailure) throw new Error(JSON.stringify(localeFailure))
console.log('locale contracts: no counterexample in 5000 generated inputs')

const { resolvePositiveInteger } = await import('./packages/latex/src/limits.ts')
const numberValues = [undefined, NaN, Infinity, -Infinity, -0, 0, 1, 7, 1.5, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER + 1]
const limitFailure = findCounterexample(
  (integer) => ({ value: numberValues[integer(0, numberValues.length - 1)], fallback: numberValues[integer(1, numberValues.length - 1)] }),
  ({ value, fallback }) => {
    try {
      const result = resolvePositiveInteger(value, fallback, 'limit')
      return (value !== undefined || Object.is(result, fallback)) && (value === undefined || Object.is(result, value))
    } catch {
      return value !== undefined && (!Number.isSafeInteger(value) || value < 1)
    }
  },
  { numRuns: 5000 },
)
if (limitFailure) throw new Error(JSON.stringify(limitFailure))
console.log('resolvePositiveInteger: no counterexample in 5000 generated inputs')

const { isNewCommand, isCompactCommand } = await import('./packages/tui/src/mini/prompt.shared.ts')
const { isRequested } = await import('./packages/ai/src/protocols/utils/image-sizing.ts')
const { isValidReadRange } = await import('./packages/core/src/environment/files.ts')
const commandValues = ['/new', '/NEW', ' /compact ', '/compact', '/other', '', 'new\n']
const extraFailure = findCounterexample(
  (integer) => ({ input: commandValues[integer(0, commandValues.length - 1)], shape: { aspect: [undefined, '', '1:1'][integer(0, 2)], resolution: [undefined, '', '1K'][integer(0, 2)] }, range: { offset: numberValues[integer(1, numberValues.length - 1)], length: numberValues[integer(1, numberValues.length - 1)] } }),
  ({ input, shape, range }) => isNewCommand(input) === (input.trim().toLowerCase() === '/new') &&
    isCompactCommand(input) === (input.trim().toLowerCase() === '/compact') &&
    isRequested(shape) === (shape.aspect !== undefined || shape.resolution !== undefined) &&
    isValidReadRange(range) === (Number.isSafeInteger(range.offset) && range.offset >= 0 && Number.isSafeInteger(range.length) && range.length >= 0),
  { numRuns: 5000 },
)
if (extraFailure) throw new Error(JSON.stringify(extraFailure))
console.log('command, image and range contracts: no counterexample in 5000 generated inputs')

const { networkPath } = await import('./packages/util/src/media.ts')
const networkPrefixes = ['', '/', '\\', '//', '\\\\', '/\\', '\\/', 'x/']
const networkFailure = findCounterexample(
  (integer) => ({ file: networkPrefixes[integer(0, networkPrefixes.length - 1)] + strings[integer(0, strings.length - 1)] }),
  ({ file }) => networkPath(file) === (file.startsWith('//') || file.startsWith('\\\\') || file.startsWith('/\\') || file.startsWith('\\/')),
  { numRuns: 5000 },
)
if (networkFailure) throw new Error(JSON.stringify(networkFailure))
console.log('networkPath: no counterexample in 5000 generated inputs')

const { isTextual } = await import('./packages/core/src/mime.ts')
const mediaTypes = ['', 'text/plain', 'text/html', 'application/json', 'application/xml', 'image/png', 'application/octet-stream', 'application/ld+json', 'application/example+xml', 'other']
const textualFailure = findCounterexample(
  (integer) => ({ mime: mediaTypes[integer(0, mediaTypes.length - 1)] }),
  ({ mime }) => {
    const result = isTextual(mime)
    return (!(mime === 'text/plain' || mime === 'application/json' || mime === 'application/xml') || result) &&
      (!(mime === 'image/png' || mime === 'application/octet-stream') || !result) &&
      (!(mime.startsWith('text/') || mime.endsWith('+json') || mime.endsWith('+xml')) || result)
  },
  { numRuns: 5000 },
)
if (textualFailure) throw new Error(JSON.stringify(textualFailure))
console.log('isTextual: no counterexample in 5000 generated inputs')

const { isRecord: utilRecord } = await import('./packages/util/src/record.ts')
const { isRecord: aiRecord } = await import('./packages/ai/src/utils/record.ts')
const { isRecord: tuiRecord } = await import('./packages/tui/src/util/record.ts')
const recordInputs = [null, undefined, 0, NaN, '', false, [], [1], {}, { name: 'x' }, new Date(0)]
const recordFailure = findCounterexample(
  (integer) => ({ value: recordInputs[integer(0, recordInputs.length - 1)] }),
  ({ value }) => {
    const expected = value !== null && typeof value === 'object' && !Array.isArray(value)
    return utilRecord(value) === expected && aiRecord(value) === expected && tuiRecord(value) === expected
  },
  { numRuns: 5000 },
)
if (recordFailure) throw new Error(JSON.stringify(recordFailure))
console.log('record contracts: no counterexample in 5000 generated inputs')

const { formatRef, switchLabel } = await import('./packages/tui/src/util/model.ts')
const refFailure = findCounterexample(
  (integer) => ({ model: { providerID: strings[integer(0, strings.length - 1)], id: strings[integer(0, strings.length - 1)], variant: [undefined, ...strings][integer(0, strings.length)] } }),
  ({ model }) => {
    const result = formatRef(model)
    return (model.variant !== undefined || result === model.providerID + '/' + model.id) &&
      (model.variant === undefined || result === model.providerID + '/' + model.id + '/' + model.variant)
  },
  { numRuns: 5000 },
)
if (refFailure) throw new Error(JSON.stringify(refFailure))
console.log('formatRef: no counterexample in 5000 generated inputs')

const { isLineRangeHash } = await import('./packages/util/src/path.ts')
const hashes = ['#L1', '#L1-L2', '#L1C2', '', '#L', '#Lx', '#l23', '#L5-10', '#L1C2-L3C4', 'file#L1']
const hashFailure = findCounterexample(
  (integer) => ({ hash: hashes[integer(0, hashes.length - 1)] }),
  ({ hash }) => {
    const result = isLineRangeHash(hash)
    return (!(hash === '#L1' || hash === '#L1-L2' || hash === '#L1C2') || result) &&
      (!(hash === '' || hash === '#L' || hash === '#Lx') || !result)
  },
  { numRuns: 5000 },
)
if (hashFailure) throw new Error(JSON.stringify(hashFailure))
console.log('isLineRangeHash: no counterexample in 5000 generated inputs')

const { verbosityLabel } = await import('./packages/tui/src/mini/verbosity.ts')
const { blockerStatus } = await import('./packages/tui/src/mini/session-data.ts')
const levels = ['quiet', 'default', 'everything', 'custom']
const views = [{ type: 'prompt' }, { type: 'permission', request: {} }, { type: 'form', request: {} }]
const labelsFailure = findCounterexample(
  (integer) => ({ level: levels[integer(0, levels.length - 1)], view: views[integer(0, views.length - 1)] }),
  ({ level, view }) => {
    const label = verbosityLabel(level)
    const status = blockerStatus(view)
    return (level !== 'quiet' || label === 'Quiet') && (level !== 'default' || label === 'Default') &&
      (level !== 'everything' || label === 'Everything') && (level !== 'custom' || label === 'Custom') &&
      (view.type !== 'prompt' || status === '') && (view.type !== 'permission' || status === 'awaiting permission') &&
      (view.type !== 'form' || status === 'awaiting form')
  },
  { numRuns: 5000 },
)
if (labelsFailure) throw new Error(JSON.stringify(labelsFailure))
console.log('verbosityLabel and blockerStatus: no counterexample in 5000 generated inputs')

const switchFailure = findCounterexample(
  (integer) => {
    const model = { providerID: strings[integer(0, strings.length - 1)], id: strings[integer(0, strings.length - 1)], variant: [undefined, ...strings][integer(0, strings.length)] }
    return { model, previous: integer(0, 1) ? { ...model } : undefined }
  },
  ({ model, previous }) => {
    const result = switchLabel(model, undefined, previous)
    return (previous === undefined || previous.providerID !== model.providerID || previous.id !== model.id || result === 'Switched variant to ' + (model.variant ?? 'default')) &&
      (previous !== undefined || model.variant !== undefined || result === 'Switched model to ' + model.providerID + '/' + model.id) &&
      (previous !== undefined || model.variant === undefined || result === 'Switched model to ' + model.providerID + '/' + model.id + '/' + model.variant)
  },
  { numRuns: 5000 },
)
if (switchFailure) throw new Error(JSON.stringify(switchFailure))
console.log('switchLabel: no counterexample in 5000 generated inputs')

const { maxScale, detailScale, zoomShortcut, clampAxis, clampView } = await import('./packages/ui/src/components/image-zoom.ts')
const ratios = [-Infinity, -1, -0, 0, 0.1, 0.5, 1, 2, 1e308, Infinity, NaN]
const zoomKeys = ['=', '+', '-', '_', '0', '', 'a']
const zoomFailure = findCounterexample(
  (integer) => ({ fitRatio: ratios[integer(0, ratios.length - 1)], key: zoomKeys[integer(0, zoomKeys.length - 1)], offset: integer(-100, 100), size: integer(-100, 100), viewport: integer(-100, 100) }),
  ({ fitRatio, key, offset, size, viewport }) => {
    const maximum = maxScale(fitRatio), detail = detailScale(fitRatio), shortcut = zoomShortcut(key), axis = clampAxis(offset, size, viewport)
    const view = clampView({ scale: 1, x: offset, y: offset }, { width: size, height: size, viewportWidth: viewport, viewportHeight: viewport, maxScale: 8 })
    return (!(Number.isFinite(fitRatio) && fitRatio > 0) || (maximum >= 1 && detail >= 1.5)) &&
      (fitRatio !== 1 || (maximum === 8 && detail === 2)) &&
      (!(key === '=' || key === '+') || shortcut === 'in') && (!(key === '-' || key === '_') || shortcut === 'out') &&
      (key !== '0' || shortcut === 'fit') && (['=', '+', '-', '_', '0'].includes(key) || shortcut === undefined) &&
      (size > viewport || (axis === 0 && view.x === 0 && view.y === 0))
  },
  { numRuns: 5000 },
)
if (zoomFailure) throw new Error(JSON.stringify(zoomFailure))
console.log('zoom contracts: no counterexample in 5000 generated inputs')

const { initialView, fillZoom, actualZoom, layoutView } = await import('./packages/tui/src/component/media/zoom.ts')
const terminalZoomFailure = findCounterexample(
  (integer) => ({ geometry: { source: { width: integer(1, 10000), height: integer(1, 10000) }, stage: { width: integer(1, 10000), height: integer(1, 10000) }, cellAspect: integer(1, 100) }, cellPixels: integer(1, 100), zoom: integer(-50, 50) }),
  ({ geometry, cellPixels, zoom }) => {
    const start = initialView(geometry.source), fill = fillZoom(geometry), actual = actualZoom(geometry, cellPixels), layout = layoutView(geometry, { zoom, x: 0, y: 0 })
    return layout.view.zoom >= 1 && layout.view.zoom <= 32 && start.zoom === 1 && Object.is(start.x, geometry.source.width / 2) && Object.is(start.y, geometry.source.height / 2) &&
      fill >= 1 && fill <= 32 &&
      (!(geometry.source.width === 1 && geometry.source.height === 1 && geometry.stage.width === 1 && geometry.stage.height === 1 && geometry.cellAspect === 1) || fill === 1) &&
      (!(geometry.source.width === 1 && geometry.source.height === 1 && geometry.stage.width === 1 && geometry.stage.height === 1 && geometry.cellAspect === 1 && cellPixels === 1) || actual === 1)
  },
  { numRuns: 5000 },
)
if (terminalZoomFailure) throw new Error(JSON.stringify(terminalZoomFailure))
console.log('terminal zoom contracts: no counterexample in 5000 generated inputs')

const names = [undefined, '', '5 hour', 'weekly', 'monthly', 'other']
const failure = findCounterexample(
  (integer) => ({ limitName: names[integer(0, names.length - 1)] }),
  ({ limitName }) => {
    const result = goWindowName(limitName)
    return (limitName !== '5 hour' || result === '5-hour') && (limitName === '5 hour' || result === limitName)
  },
  { numRuns: 5000 },
)
if (failure) throw new Error(JSON.stringify(failure))
console.log('goWindowName: no counterexample in 5000 generated inputs')

const { countPatch } = await import('./packages/core/src/vcs/patch.ts')
const lines = ['', '+added', '-removed', '+++ header', '--- header', ' context']
const patchFailure = findCounterexample(
  (integer) => ({ patch: Array.from({ length: integer(0, 12) }, () => lines[integer(0, lines.length - 1)]).join('\n') }),
  ({ patch }) => {
    const result = countPatch(patch)
    return result.additions >= 0 && result.deletions >= 0 &&
      (patch !== '' || (result.additions === 0 && result.deletions === 0))
  },
  { numRuns: 5000 },
)
if (patchFailure) throw new Error(JSON.stringify(patchFailure))
console.log('countPatch: no counterexample in 5000 generated inputs')

const { estimateCost } = await import('./packages/ai/src/cost.ts')
const costFailure = findCounterexample(
  (integer) => ({ inputTokens: integer(0, 1000000), outputTokens: integer(0, 1000000) }),
  ({ inputTokens, outputTokens }) => {
    const cost = {}
    const usage = { inputTokens, outputTokens }
    const result = estimateCost(cost, usage, {})
    return !(cost.text === undefined && cost.image === undefined && cost.audio === undefined && cost.video === undefined && cost.webSearch === undefined && cost.multipliers === undefined && usage.webSearches === undefined) || result === 0
  },
  { numRuns: 5000 },
)
if (costFailure) throw new Error(JSON.stringify(costFailure))
console.log('estimateCost: no counterexample in 5000 generated inputs')


const { estimateTokens, promptCharsPerToken } = await import('./packages/core/src/session/context-usage-classify.ts')
const tokenFailure = findCounterexample(
  (integer) => ({ chars: integer(-10000, 10000), cpt: integer(-10, 10) }),
  ({ chars, cpt }) => {
    const result = estimateTokens(chars, cpt)
    return (chars > 0 || result === 0) && (!(chars > 0 && Number.isFinite(chars) && cpt > 0 && Number.isFinite(cpt)) || result >= 0)
  },
  { numRuns: 5000 },
)
if (tokenFailure) throw new Error(JSON.stringify(tokenFailure))
console.log('estimateTokens: no counterexample in 5000 generated inputs')


const sources = ['', 'core/codemode', 'tool/read', 'api/request', 'other']
const sourceFailure = findCounterexample(
  (integer) => ({ source: sources[integer(0, sources.length - 1)] }),
  ({ source }) => {
    const result = promptCharsPerToken(source)
    return (result === 3.5 || result === 4) && (!(source === 'core/codemode' || source.startsWith('tool/') || source.startsWith('api/')) || result === 3.5) && ((source === 'core/codemode' || source.startsWith('tool/') || source.startsWith('api/')) || result === 4) && (source !== '' || result === 4)
  },
  { numRuns: 5000 },
)
if (sourceFailure) throw new Error(JSON.stringify(sourceFailure))
console.log('promptCharsPerToken: no counterexample in 5000 generated inputs')


const { isFallbackTitle } = await import('./packages/util/src/session-title-fallback.ts')
const titles = [undefined, '', 'New session - 2026-12-30T00:00:00.000Z', 'Child session - 2026-12-30T00:00:00.000Z', 'other', 'New session - invalid']
const titleFailure = findCounterexample(
  (integer) => ({ title: titles[integer(0, titles.length - 1)] }),
  ({ title }) => {
    const result = isFallbackTitle(title)
    return (title !== undefined || result === true) &&
      (title !== 'New session - 2026-12-30T00:00:00.000Z' || result === true) &&
      (title !== 'Child session - 2026-12-30T00:00:00.000Z' || result === true) &&
      (title !== '' || result === false) &&
      (!result || title === undefined || title.startsWith('New session - ') || title.startsWith('Child session - '))
  },
  { numRuns: 5000 },
)
if (titleFailure) throw new Error(JSON.stringify(titleFailure))
console.log('isFallbackTitle: no counterexample in 5000 generated inputs')



const providers = [undefined, { id: 'opencode-go', integrationID: 'opencode' }, { id: 'other', integrationID: 'opencode' }, { id: 'other' }, { id: 'other', integrationID: 'other' }]
const servedFailure = findCounterexample(
  (integer) => ({ provider: providers[integer(0, providers.length - 1)] }),
  ({ provider }) => {
    const result = servedByConsole(provider)
    return (provider !== undefined || result === false) &&
      (provider === undefined || provider.id !== 'opencode-go' || result === false) &&
      (provider === undefined || provider.integrationID === 'opencode' || result === false) &&
      (provider === undefined || provider.integrationID !== 'opencode' || provider.id === 'opencode-go' || result === true)
  },
  { numRuns: 5000 },
)
if (servedFailure) throw new Error(JSON.stringify(servedFailure))
console.log('servedByConsole: no counterexample in 5000 generated inputs')


const costs = [[], [{ input: 1 }], Array(1)]
const levelFailure = findCounterexample(
  (integer) => ({ reached: integer(0, 1) === 1, left: integer(-10, 10), cost: costs[integer(0, costs.length - 1)] }),
  ({ reached, left, cost }) => {
    const usage = { reached, left, resetsAt: 0, limits: [] }
    const model = { id: 'model', providerID: 'provider', cost, limit: { context: 1000 } }
    const result = usageLevel(usage, model)
    return (!(usage.reached || usage.left <= 0) || result === 'reached') &&
      (!(!usage.reached && usage.left > 0) || result !== 'reached')
  },
  { numRuns: 5000 },
)
if (levelFailure) throw new Error(JSON.stringify(levelFailure))
console.log('usageLevel: no counterexample in 5000 generated inputs')

const { cacheHitPercent } = await import('./packages/util/src/session-turn.ts')

const cacheEqualFailure = findCounterexample(
  (integer) => ({ count: [1, 100, 1e308][integer(0, 2)] }),
  ({ count }) => {
    const tokens = { input: 0, cache: { read: count, write: count } }
    const result = cacheHitPercent(tokens)
    return !(tokens.input === 0 && tokens.cache.read > 0 && Number.isFinite(tokens.cache.read) && tokens.cache.read === tokens.cache.write) || result === 50
  },
  { numRuns: 5000 },
)
if (cacheEqualFailure) throw new Error('cacheHitPercent equal counts: ' + JSON.stringify(cacheEqualFailure))

const counts = [0, 1, 100, 1e308, Infinity, NaN]
const cacheFailure = findCounterexample(
  (integer) => ({ input: counts[integer(0, counts.length - 1)], read: counts[integer(0, counts.length - 1)], write: counts[integer(0, counts.length - 1)] }),
  ({ input, read, write }) => {
    const result = cacheHitPercent({ input, cache: { read, write } })
    return result === undefined || (result >= 0 && result <= 100)
  },
  { numRuns: 5000 },
)
if (cacheFailure) throw new Error('cacheHitPercent: ' + JSON.stringify(cacheFailure, (_, value) => typeof value === 'number' && !Number.isFinite(value) ? String(value) : value))
console.log('cacheHitPercent: no counterexample in 5000 generated inputs')

const { head, tail } = await import('./packages/util/src/text-boundary.ts')
const texts = ['', 'hello', '😀x', 'a😀', '\ud800', '\udc00']
const limits = [NaN, -1, -0, 0, 0.5, 1, 2, 3, Infinity]
for (const clip of [head, tail]) {
  const failure = findCounterexample(
    (integer) => ({ text: texts[integer(0, texts.length - 1)], limit: limits[integer(0, limits.length - 1)] }),
    ({ text, limit }) => {
      const result = clip(text, limit)
      return (limit < 0 || Number.isNaN(limit) || result.length <= limit) &&
        (!(text.length <= limit) || result === text)
    },
    { numRuns: 5000 },
  )
  if (failure) throw new Error(`${clip.name}: ${JSON.stringify(failure)}`)
  console.log(`${clip.name}: no counterexample in 5000 generated inputs`)
}

