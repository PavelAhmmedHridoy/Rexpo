# script/src/commands — one file per subcommand

Each command the script entry can run is its own module with one exported
function. No command body lives inline in the dispatcher: routing says
*which* module, this folder says *what it does*.

## Files

| File | Exports | Job |
| --- | --- | --- |
| `main.js` | `main()` | The full pipeline — install then `runAll()`. Only server modes (bare / `dev` / `start` / `all`) reach it. Returns 1 when the install step or any pipeline stage failed. |
| `deps.js` | `cmdDeps(argv, { root })` | Reconcile the root dependency bundles from what `src/` imports. Prints the added/unresolved counts. Never starts a server or a package manager. |
| `sync.js` | `cmdSync(argv, { root })` | Regenerate the enabled templates through the route connectors; with `--from-template` (alias `--pull`), copy a template's files back into the root instead. Target flags scope it to one template. |
| `convert.js` | `cmdConvert(args)` | One conversion pass; with `--once` / `--no-watch` stop there, otherwise arm the live watcher and return (SIGINT closes it cleanly). Returns 1 when a connector failed or the watcher could not start. |
| `expo-update.js` | `cmdExpoUpdate(argv)`, `forwardArgs(argv)` | Like `npx expo install --check` (or `--fix`): verifies installed Expo SDK packages in `template/expo` and, with `--fix`, runs `expo install --fix` through the detected package manager. Requires `script/expo-update/` in-process — no shell, no cwd-relative path. `forwardArgs` strips only the wrapper's own flags (`--skip-check`, `--no-check`); the expo modes `--fix` / `--check` and every other flag are forwarded untouched. Returns 0/1/2 (ok / stale / error). |

## Conventions every command follows

- **Signature**: `(argv, { root }?) => number` — the return value is the
  process exit code; `0` success, non-zero failure.
- **Error handling**: the body runs under `command()` from
  `support/errors.js`, so a throw is logged as one clean line (full stack
  only when `DEBUG` is set) and mapped to exit code 1 (2 for
  `expo:update`, whose contract reserves 2 for errors).
- **`root` option**: defaults to `process.cwd()`; the `rexpo` CLI passes its
  `REXPO_ROOT`-aware `PACKAGE_ROOT` so both entry points can share one body
  while resolving different project roots.
- **Shared bodies**: `cli/commands/maintenance.js` requires `deps.js` and
  `sync.js` directly — the same function runs for `rexpo deps` and
  `node script/src/index.js deps`.
