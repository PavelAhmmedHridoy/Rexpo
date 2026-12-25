# script/watcher/check — the watcher's preflight

The watcher mirrors root edits into the templates in real time, so it must
refuse to start on a root that would produce silently-wrong output. Three
checks run before chokidar is armed, in `rexpo doctor`'s order — all of them
(not fail-fast), so one run reports every problem, but any failure means the
watcher does not start.

Replaces the former `check.js` (248 lines of ANSI tables + three checks);
`require("./check")` resolves to `index.js`, so callers are unchanged.

## Files

| File | Job |
| --- | --- |
| `index.js` | `runPreflightChecks(config, packageRoot)` — runs checks 1→3, prints the final verdict on failure, returns `true` only when all passed. Also re-exports each check and the color channels (unchanged public surface). |
| `source-dir.js` | **Check 1: `src/` exists and is readable.** Nothing is routable without it, and the first thing a broken project loses is its routes. Missing = FAIL; empty = WARN (the first file may be about to be created). Exports `SOURCE_DIR`. |
| `source-mode.js` | **Check 2: a source mode is declared.** The AST passes pick from `source.react` / `source.expo`; with neither set, a `<div>` reaches Metro untransformed — a runtime failure, the worst kind to catch late. Missing config file = WARN (built-in defaults apply); missing block or both flags false = FAIL. |
| `bundle-files.js` | **Check 3: generated manifests are in step.** Each enabled template's `package.json` / `tsconfig.json` must be byte-identical to what the root bundle would generate (derived at runtime, so customised `package.expo` / `tsconfig.expo` are honoured — the same comparison `rexpo doctor`'s bundle-files check makes). A hand-edited or replaced scaffold would be silently reverted by the watcher on the next change = FAIL. |

## Output channels

Colors come from `support/log.js` (one implementation for the whole
generator): red for FAIL on stderr, yellow for WARN, green for pass lines —
plain text when stdout is not a TTY, `NO_COLOR` is set, or `FORCE_COLOR=0`,
so redirected logs stay machine-readable.
