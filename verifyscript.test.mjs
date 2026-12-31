import { findCounterexample } from '@verifyscript/core'
import { goWindowName } from './packages/tui/src/util/usage-limits.ts'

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
