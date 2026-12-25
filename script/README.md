# script

The `script/` folder holds the generator's control point and the subcommands
the package runs. `script/src/index.js` is the single entry point: every
`node script/<name>.js` command, and every root `package.json` script, ends up
here.

## Commands

| Command | What it does |
| --- | --- |
| `node script/src/index.js` | Run the full script pipeline (`dev`/`start` package flow). |
| `node script/src/index.js dev` | Start only the react (web) dev server. |
| `node script/src/index.js start` | Start only the expo (native) server. |
| `node script/src/index.js deps` | Reconcile the root dependency bundles from `src/` imports. |
| `node script/src/index.js convert` | Convert `src/` for every enabled target and keep watching. |
| `node script/src/index.js convert --once` | Convert `src/` for every enabled target, no live watch. |
| `node script/src/index.js sync` | Regenerate the enabled templates without starting a server. |
| `node script/src/index.js sync --web` | Regenerate the web target only. |
| `node script/src/index.js sync --expo` | Regenerate the native target only. |
| `node script/src/index.js sync --web --from-template` | Copy the web template back into the root. |
| `node script/src/index.js sync --expo --from-template` | Copy the native template back into the root. |
| `node script/src/index.js expo:update` | Like `npx expo install --check`: verify the installed Expo SDK packages in `template/expo` match the declared ranges and print the fix command when something is stale. |
| `node script/src/index.js expo:update --fix` | Same probe, then actually run `expo install --fix` through the detected package manager inside `template/expo` (120s timeout) so the template ends up updated. |
| `node script/src/index.js doctor` | Terminal-side preflight for the whole project. |
| `node script/src/index.js help` | Show the same help text as `rexpo help`. |

The `expo:update` command lives in its own folder, `script/expo-update/`,
separate from the main `script/src/` entry point. It owns two flags:

| Flag | Effect |
| --- | --- |
| `--fix` | After a stale probe, run `expo install --fix` in `template/expo` through the detected package manager (lockfile → launching PM → npm). |
| `--check` | Probe only — the default mode, accepted for symmetry with the expo CLI. |

Anything else in argv is forwarded to `expo install --check`. Exit codes:
`0` all packages match or were fixed, `1` stale without `--fix`, `2` the probe
could not run or the fix failed. See `script/expo-update/README.md`.

## Layout

| Path | Purpose |
| --- | --- |
| `script/src/index.js` | Stage 1 — the single script entry point (thin: routing + exit codes only). |
| `script/src/dispatch.js` | Stage 1 — the subcommand routing table (one case per command). |
| `script/src/commands/` | Stage 1 — one file per command body (`main`, `deps`, `sync`, `convert`, `expo-update`). |
| `script/index.js` | Thin alias that forwards to `script/src/index.js`. |
| `script/runner/index.js` | Stage 5 — the runner entry: re-exports `target.js`, `run-all.js`, `dev.js`, `start.js`; legacy subcommands forward to Stage 1. |
| `script/runner/target.js` | Stage 5 — `resolveTarget` + `scopedConfig` (pure). |
| `script/runner/run-all.js` | Stage 5 — the pipeline: deps → connectors → server(s) → watchers; returns a failure count. |
| `script/install/index.js` | Install dependencies inside the bundled templates. |
| `script/deps/` | Dependency reconciliation, bundles, scanning, and `addPackage`. |
| `script/connector/` | Stage 2 — route-aware connectors for `src/` → templates (`loader.js`, `sync.js`, `single-file.js`, `semantic.js`, `index.js`). |
| `script/connector/config/special/` | Stage 2 — the `specialFiles` subsystem, one file per concern. |
| `script/converter/` | Stage 3 — AST-oriented converter for `src/` → templates. |
| `script/watcher/` | Stage 4 — live file watcher (`live.js`, `paths.js`, `mirror.js`, `check/`). |
| `script/expo-update/` | `expo:update` — the `npx expo install --check`-style probe for the native target. |
| `script/support/paths.js` | The project root (`REXPO_ROOT` honoured). |
| `script/support/config.js` | The single config loader; reads `rexpo.config.js`. |
| `script/support/log.js` | The one logging module (color channels, prefixes, `reportError`). |
| `script/support/errors.js` | Error isolation: `guarded()`, `command()`, `installProcessGuards()`. |
| `script/support/contain.js` | Path containment for every write. |
| `script/cli/` | `rexpo` CLI dispatch: install, dev, start, all, deps, sync, doctor. |

Everything the package does ends up in `script/src/index.js`, so a new command
is one function in `script/src/commands/` and one line in `src/dispatch.js`.

## The 5-stage pipeline

The folder layout follows Rexpo's pipeline stages:

| Stage | Folder | Job |
| --- | --- |
| 1. **Command Entry** (`dev` / `start` / `start -c`) | `src/` + `cli/` | CLI routing, argument parsing, environment invocation |
| 2. **Connect** | `connector/` | File/folder mapping between `src/` and both templates |
| 3. **Convert** | `converter/` | Source-to-deploy code transformation |
| 4. **Watch** | `watcher/` | Filesystem observation and delta change tracking |
| 5. **Server Run** | `runner/` | Development server startup sequences |

Shared foundations: `support/` (paths, config, package-manager detection, path
containment, logging, error isolation) and `io.js` (write-only-on-change
filesystem helpers).
