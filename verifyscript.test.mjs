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
