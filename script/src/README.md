# script/src — Stage 1: Command Entry

The command-entry stage: CLI routing, argument parsing, and environment
invocation for `node script/src/index.js <command>`. Root `package.json`
`main` points at `index.js`, so every form of the command arrives here.

This directory used to be one 285-line file mixing the pipeline body, four
command bodies, a routing switch, and the process bootstrap. Each concern now
has its own file; `index.js` only decides which entry runs and sets the
process exit code.

## Files

| File | Job |
| --- | --- |
| `index.js` | The thin entry: installs the process error guards (`support/errors.js`), classifies argv as a server mode (bare / `dev` / `start` / `all` / leading flag → `main()`) or a maintenance subcommand (→ dispatch), and sets `process.exitCode`. Also the module's public export surface (`main`, `cmdDeps`, `cmdSync`, `cmdExpoUpdate`, `runScriptSubcommand` — the names `script/runner/index.js`'s legacy forwarders require). |
| `dispatch.js` | Stage 1's routing table: subcommand name → command module. Each case is one line delegating to `commands/`; `dev`/`start`/`all`/`doctor`/`help` forward to `cli/index.js` (which owns their flag text). Knows nothing about command bodies. |
| `commands/main.js` | `main()` — the full pipeline: `runInstall()` then `runAll()`, returning non-zero when either fails. **The only path that may start servers.** |
| `commands/deps.js` | `cmdDeps()` — reconcile dependency bundles. Shared with the `rexpo` CLI. |
| `commands/sync.js` | `cmdSync()` — regenerate templates (or pull with `--from-template`). Shared with the `rexpo` CLI. |
| `commands/convert.js` | `cmdConvert()` — one conversion pass, then optional live watch. This switch case used to exist byte-for-byte twice (here and in the runner's forwarders); it lives once now. |
| `commands/expo-update.js` | `cmdExpoUpdate()` — in-process delegation to `script/expo-update/`, stripping wrapper-only flags. |

## Why the split

- **One routing place.** Adding a command = one require + one case in
  `dispatch.js`; no new inline bodies.
- **No duplicated switch.** `runner/index.js` and `cli/commands/maintenance.js`
  both carried copies of these command bodies, which drifted silently.
  Both now delegate here (maintenance passes its `REXPO_ROOT`-aware root).
- **Exit codes everywhere.** Command bodies run under `command()` from
  `support/errors.js`: a throw logs one clean line (stack only under
  `DEBUG`) and returns non-zero instead of crashing mid-write or, worse,
  exiting 0 on a half-done job.

## Dispatch guarantee

Only server modes reach `main()`. Maintenance commands (`sync`, `deps`,
`convert`, `expo:update`) must never trigger `<pm> install` inside the
templates or bind a dev server — routing them through `main()` used to do
exactly that on a plain `node script/src/index.js sync`.
