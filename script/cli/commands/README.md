# script/cli/commands — one file per `rexpo` command

Each command the `rexpo` binary dispatches to is its own module. The
dispatcher (`../index.js`) does argument parsing and routing only; the
bodies live here.

## Files

| File | Job |
| --- | --- |
| `install.js` | `rexpo install [pkg] [flags]` — reconcile bundles from what `src/` imports, or add a named package to the target(s) that need it. Also exports `refreshManifests`. |
| `servers.js` | `rexpo dev` / `rexpo start` / `rexpo all` — maps the command to a target (`react` / `expo` / `all`) and runs `runAll()` from the runner (Stage 5). The three commands differ only in the target. |
| `maintenance.js` | `rexpo deps` and `rexpo sync`. **Thin delegation**: the bodies live once in `script/src/commands/` (Stage 1) so the CLI, `node script/src/index.js <sub>`, and the legacy runner forwarders can never drift apart. This file only supplies the CLI's `REXPO_ROOT`-aware `PACKAGE_ROOT` as the `root` option. |
| `doctor.js` | `rexpo doctor` — offline preflight: bundles, installed packages, Expo SDK compatibility, typecheck, generated files. Body lives in `script/doctor/`. |

## Why maintenance.js got thin

`cmdDeps` / `cmdSync` were implemented three times (here, in
`script/src/index.js`, and again via the runner's forwarders) with subtly
different roots (`process.cwd()` vs `REXPO_ROOT`). They now call the shared
`src/commands/deps.js` and `src/commands/sync.js` with an explicit `root`,
preserving each entry point's original root semantics behind one body.
