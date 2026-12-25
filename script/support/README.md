# script/support

The facts and primitives every other folder needs, each of which used to exist as several divergent copies (four config loaders with three different fallbacks, three package-manager detectors, per-folder root computation, per-folder catch-and-log boilerplate).

| File | Job |
| --- | --- |
| `paths.js` | The project root. `PACKAGE_ROOT` is the checkout this tool ships in; `resolvePackageRoot()` honours `REXPO_ROOT`, which lets the CLI and tests be pointed at a fixture project without touching this one. |
| `config.js` | The one loader for `rexpo.config.js`, merged over `DEFAULT_CONFIG` (deploy both targets, ports 7681 / 8081, `monitor.debounceMs` 150) so call sites can dereference `config.ports.web` without a second guess at defaults. |
| `package-manager.js` | `detectPackageManager()` from `npm_config_user_agent` — the only signal that survives being invoked through a script alias. Returns `null` when launched by hand (`node script/...`), leaving the fallback choice to the caller. |
| `log.js` | The one logging module: `errorRed` / `warnYellow` / `okGreen` color channels (TTY / `NO_COLOR` / `FORCE_COLOR` aware), `from(prefix)` for a named logger (`info`/`warn`/`error`/`ok`), and `reportError(label, err)` — the standard "one clean line now, stack only under `DEBUG`" error print. Replaces the per-folder ANSI tables (watcher/check used to carry its own). |
| `errors.js` | Error isolation every new module wraps itself in: `guarded(label, fn, fallback)` runs a step and converts any throw to a labeled log + fallback instead of a mid-write crash; `command(label, fn, fallback)` is the CLI variant returning a proper exit code (the fallback is the code used when `fn` throws — `expo:update` passes 2, its reserved error code); `installProcessGuards(label)` installs the last-resort `unhandledRejection` / `uncaughtException` handlers (exit non-zero with a diagnosis) — installed once per entry point. |

Nothing here requires anything else under `script/` except `paths.js` ← `config.js` and `log.js` ← `errors.js`, so every other folder can depend on support without cycles.
