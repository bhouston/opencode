# VerifyScript contracts

This branch adds VerifyScript contracts to OpenCode. Check them with VerifyScript 0.0.24:

```sh
bun install --frozen-lockfile
bun run verify
```

The check verifies 217 functions and methods and ends with no diagnostics. It takes about three minutes.

The contracts cover five folders: `packages/util/src`, `packages/locale/src`, `packages/latex/src`, `packages/tui/src/util` and `packages/merman/src`. They describe coordinates and routes of diagrams, limits of shortened texts, paths, locales, durations, session steps and the parsers of the Mermaid diagrams. The other folders of the project have no contracts.

`verifyscript.d.ts` holds what the check assumes about two imported packages: `string-width` returns a whole number that is at least 0, and `decodeHTMLStrict` of `entities` returns a text without `&` unchanged. A `@requires` clause names the inputs that a proof covers. Nothing checks the callers that have no contract.

The type `int` comes from `@verifyscript/core`, is only a type and leaves no trace at run time.

`bun run verifyscript.test.mjs` calls more functions of the same folders with generated inputs. These tests prove nothing.
