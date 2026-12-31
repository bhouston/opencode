import { findCounterexample } from '@verifyscript/core'
import { goWindowName, servedByConsole, usageLevel } from './packages/tui/src/util/usage-limits.ts'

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
    return (result === 3.5 || result === 4) && (source !== 'core/codemode' || result === 3.5) && (source !== '' || result === 4)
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

