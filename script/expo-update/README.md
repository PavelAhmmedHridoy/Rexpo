# script/expo-update — `expo:update`

The `npx expo install --check`-style probe for the native target, plus the
matching fix step. It is its own folder, separate from `script/src/`, because
it is the only subcommand that shells out to the expo CLI.

## What it does

1. Detects the package manager that owns `template/expo`.
2. Runs `<pm> expo install --check` inside `template/expo` with `CI=true`
   (so the probe exits instead of opening the dev server).
3. Reports the stale packages, and — with `--fix` — runs
   `<pm> expo install --fix` in the same folder.

## Flags

| Flag | Effect |
| --- | --- |
| `--fix` | After a stale probe, execute the install step (`expo install --fix`) instead of only printing the command. |
| `--check` | Probe only — the default mode, accepted for symmetry with the expo CLI (it is not forwarded a second time). |
| anything else | Forwarded verbatim to `expo install --check` (e.g. `--verbose`), and to `expo install --fix` when fixing. |

Flags owned by the wrapper in `src/commands/expo-update.js`
(`--skip-check`, `--no-check`) never reach this module.

## Package manager detection

`resolvePackageManager()` picks the manager that will run expo, in order:

1. the lockfile inside `template/expo` (it owns the install),
2. the lockfile in the project root,
3. `npm_config_user_agent` — the manager that launched this process,
4. `npm`.

The launcher is then `pnpm expo …` / `yarn expo …`, `bunx expo …` for bun, or
`npm exec -- expo …` for npm. Detecting first matters: `expo install --fix`
writes a lockfile, so running it through the wrong manager is how a template
ends up with two.

## The fix step

`applyFix()` runs the fix with `cwd = template/expo`, `CI=true` and
`FIX_TIMEOUT_MS = 120000`, so a slow registry does not abort a legitimate
install half-way. It fails fast with an actionable message when the template
has no `node_modules`, and maps every failure mode (missing package manager,
timeout, non-zero exit) to one line instead of a stack trace.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | All packages match, or `--fix` completed successfully. |
| `1` | Packages are stale and `--fix` was not passed. |
| `2` | Error: the probe could not run, or the install failed. |

The module never throws — each step catches its own failure and returns an
exit code; `command()` in `src/commands/expo-update.js` is the last line of
defence and maps a throw to `2`.

## Files

| Path | Purpose |
| --- | --- |
| `index.js` | The probe, the fix, flag splitting, PM detection and the exit-code contract. |
| `index.test.js` | The contract above: flag forwarding, PM detection, timeouts, exit codes — all against an injected runner, so the suite never touches the network. |
