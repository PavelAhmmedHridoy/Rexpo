# script/connector/config/special — the `specialFiles` subsystem

Per-target copies of root files that no route connector claims: `.env`
pairs, `metro.config.js` for Expo only, `vite.config.ts` for React only,
renamed copies (`{ from, to }`), and the watcher's dot-file allowlist.
Replaces the former single `special.js` (326 lines mixing all of it);
`require("./config/special")` resolves to `index.js`, so callers are
unchanged.

## Files

| File | Job |
| --- | --- |
| `index.js` | The public surface: re-exports every function below, so existing `require("./config/special")` callers keep working. |
| `entries.js` | **Parsing the config (pure, no fs).** `specialFiles` block for a target, `includesFor` (declared list, or the `.env` defaults, or `"none"`), `excludesFor`, `isExcluded`, `resolveEntry` (string or `{ from, to }` → normalized pair, malformed → null). |
| `copy.js` | **Writing one file.** `copySpecialFile` pins BOTH ends with `containedIn()` before reading (`from` under the project root, `to` under this template), runs the secret scan, then copies through `io.copyFileIfChanged`. Unsafe entries warn and skip (never fatal); copy errors are caught per file. |
| `secrets.js` | **The env-key scanner.** `warnOnSecretKeys` reads a `.env*` file, extracts secret-shaped KEY NAMES (SECRET/TOKEN/PASSWORD/… excluding `VITE_`/`EXPO_PUBLIC_`), and warns once per file per run — key names only, never values. `riskyKeysIn` is exported separately as a pure, testable core. |
| `sync.js` | **The full-sync pass.** Walks a target's includes, resolves each entry, copies it, logs one line per written file. Malformed entries warn and are skipped. |
| `live.js` | **The watcher path.** `syncSpecialChange` / `removeSpecialChange` — per changed or deleted root file, copy into (or unlink from) every enabled target that includes it. Runs before the route connectors in the watcher, because their raw fallback would copy 1:1 instead of honouring `{ from, to }`. |
| `watch.js` | **The watcher's allowlist.** `watchableDotNames(config)` — every dot-named include across enabled targets, so `createIgnoreFilter` lets `.env` through despite root dot-files being otherwise ignored. |

## Data flow

```
rexpo.config.js specialFiles
        │
        ▼
   entries.js ── resolves includes/excludes for a target
        │
        ├─► sync.js   (full sync) ──► copy.js ──► io.copyFileIfChanged
        ├─► live.js   (watcher)   ──► copy.js        │
        └─► watch.js  (ignore filter allowlist)      ▼
                                              secrets.js (warn once)
```
