# VerifyScript study

Run `bun install --ignore-scripts --frozen-lockfile` followed by `bun run verify` with VerifyScript 0.0.24. The three configurations currently verify 34 functions and methods. This is a partial study, not project-wide coverage: most production files have not been assessed. Some contracts cover only selected examples or repeat simple function bodies; use `vsc check --config verify.tui.config.js --review` to inspect their strength.

Run `bun run verifyscript.test.mjs` for generated-input checks. It currently exits with a known suspected extreme-number counterexample in cache hit percentage. The patch parser's four verified helpers and the private string-label and zoom helpers are private and have not been exercised directly by generated inputs; the existing patch tests exercise the public parser and updater.
