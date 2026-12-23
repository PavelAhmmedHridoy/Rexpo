# rexpo

Write the app once in React, ship it as a website **and** an Expo (React Native) app.

You edit files in `src/`; every sync transpiles them into two real, independent projects:

| Template | Stack |
| --- | --- |
| `template/react` | Vite + React + Tailwind CSS v4 |
| `template/expo` | Expo Router + NativeWind |

Neither template is hand-maintained — both are regenerated from `src/`. The full
pipeline guide lives in [`script/README.md`](script/README.md); every folder under
`script/` carries its own README.

```bash
pnpm install
pnpm rexpo install   # detect what src/ imports, reconcile deps, install
pnpm dev             # web only    → http://localhost:7681
pnpm start           # native only → http://localhost:8081
```

---

## The `@/` wildcard alias

One alias covers the whole source root. Configure it once and every folder —
present or future — is reachable with no per-folder mapping and no nested
relative paths:

```ts
import { format } from "@/lib/format";      // src/lib/format
import { Button }     from "@/components/Button";
import { api }        from "@/services/api";   // a folder created tomorrow
```

It is declared in the project settings, not in each file:

| Where | `@/*` points at |
| --- | --- |
| `tsconfig.json` / `tsconfig.app.json` (authoring root) | `./src/*` |
| `template/react` (`tsconfig.app.json` + `vite.config.ts`) | `./src/*` |
| `template/expo` (`tsconfig.json`) | `./*` (Expo's files live at its root) |

`@root/*` is the mirror alias for the current project's own root, and
`@script/*` / `@rexpo/*` reach the generator tree while authoring. Vite does not
read `tsconfig` paths itself, so `resolve.alias` in `vite.config.ts` mirrors the
same two entries; Metro/Expo reads `tsconfig.json` `paths` directly, so the
native side is configured by that one file. Aliases are shielded from the
dependency scanner — an `@/…`, `@root/…` or `@rexpo/…` import can never be
written into `package.json` as if it were an npm package.

---

## Dynamic file and route naming

Route folders use the conventions both routers already share. The generator
treats `[brackets]` as route parameters (never as characters to escape) and
`(parentheses)` as organizational folders that never reach the URL:

| You write | Web route (generated `main.tsx`) | Native route (expo-router) |
| --- | --- | --- |
| `src/@pages/about.tsx` | `/about` | `/about` |
| `src/@pages/index.tsx` | `/` | `/` |
| `src/@pages/[id].tsx` | `/:id` | `/[id]` |
| `src/@pages/[...slug].tsx` | `/*` | `/[...slug]` |
| `src/@pages/blog/index.tsx` | `/blog` | `/blog` |
| `src/@pages/(shop)/sale.tsx` | `/sale` — `(shop)` dropped | `/sale` — group dropped |
| `src/@pages/blog/[id].tsx` | `/blog/:id` | `/blog/[id]` |

The `@pages` prefix is an authoring convention only — **neither template
grows a `pages/` folder**. Routes land where each router wants them:
directly under `src/` for react-router, directly under expo-router's root
(`app/`, or `src/app/`) for native.

Rules, applied by `script/connector/entry/sources.js` on the web side and by
expo-router natively on the native side:

- **`[filename]`** is a dynamic parameter: `[id]` → `:id`, `[...slug]` → `*`.
- **`folder/`** nests routes; `index` inside a folder names the folder's own
  route (`blog/index.tsx` → `/blog`).
- **`(folder)/`** is a route group: it scopes files (and their layout) but is
  stripped from the path.
- File generation and copying pass these names through untouched — the
  connectors never escape or rewrite them, so the same authored folder works
  for both routers.

---

## Layouts: root shell, page layouts, and the connector

Two kinds of layout, both **staying exactly where they were written** — no file
is moved to be wrapped by anything:

| Layout | Where you write it | Web target | Native target |
| --- | --- | --- | --- |
| Root shell | `src/@layout.tsx` | `template/react/src/@layout.tsx`, imported by the generated `main.tsx` around the whole app | `template/expo/components/root-layout.tsx`, wrapped around `<Slot />` by the generated `app/_layout.tsx` (writing your file into `app/_layout.tsx` directly would delete expo-router and blank the screen) |
| Page layout | `src/@pages/**/_layout.tsx` (or `layout.tsx`) | stays in `template/react/src/**`; the generated entry imports it and wraps every page in its folder | written beside its pages as `_layout.tsx` — expo-router's nested-layout convention |

The connector works in two halves:

1. `script/connector/layout/` routes the **root shell** per target and runs its
   cleanups (drop the CSS import for native, wrap multi-root JSX).
2. `script/connector/entry/` **generates the bootstrap**: for every page it
   collects the chain of layouts from `@pages` down to the page's own folder,
   outermost first, and wraps the page component in it — a wrapper, not a move:

   ```tsx
   <Route path="/blog/:id" element={<BlogLayout><BlogIdPage /></BlogLayout>} />
   ```



   The Expo-side file name change is intentional: `layout.<ext>` in `src/` becomes
   `_layout.<ext>` in the generated Expo tree. Pull reverses that, so a file you
   edit in the template still returns to the same `layout.<ext>` name in `src/`.


### Expo router root: `app/` or `src/app/`

Expo Router reads `<project>/app`, or `<project>/src/app` when no root `app/`
exists. Every connector resolves this through
`script/connector/expo-app-dir.js` instead of hardcoding it:

- an existing `src/app/` is honoured — new routes land there, not in a second
  tree the router never reads;
- the root `app/` wins when both exist (expo-router's own precedence);
- when neither exists, files are generated into the conventional root `app/` —
  no tool ever scaffolds a `src/` directory an Expo project does not use.

---

## Dynamic @folder system

Rexpo uses a dynamic `@folder` convention for organizing source files. Any folder
whose name begins with `@` is automatically mirrored into both templates with the
`@` removed.

### Reserved semantic constructs

Only these `@` names have special meaning:

| Source | React target | Expo target |
| --- | --- | --- |
| `src/@app.tsx` | `template/react/src/App.tsx` | `template/expo/app/index.tsx` |
| `src/@layout.tsx` | `template/react/src/@layout.tsx` | `template/expo/components/root-layout.tsx` |
| `src/@pages/...` | `template/react/src/pages/...` | `template/expo/app/...` |

Everything else beginning with `@` is an **ordinary dynamic folder** — there is
no predefined list, no registration, and no configuration.

### Dynamic @folder examples

```
src/@components/Button.tsx        → React: template/react/src/components/Button.tsx
                                   → Expo: template/expo/components/Button.tsx

src/@services/api.ts              → React: template/react/src/services/api.ts
                                   → Expo: template/expo/services/api.ts

src/@hooks/useAuth.ts             → React: template/react/src/hooks/useAuth.ts
                                   → Expo: template/expo/hooks/useAuth.ts

src/@r/t.tsx                      → React: template/react/src/r/t.tsx
                                   → Expo: template/expo/r/t.tsx

src/@foo/home.tsx                 → React: template/react/src/foo/home.tsx
                                   → Expo: template/expo/foo/home.tsx
```

### Nested dynamic folders

Nested `@` folders work automatically at any depth:

```
src/@foo/@bar/@baz/test.tsx

  → React: template/react/src/foo/bar/baz/test.tsx
  → Expo: template/expo/foo/bar/baz/test.tsx
```

Each `@` segment is stripped, and the folder structure is preserved.

### No common folder registry

Rexpo does not maintain a predefined list of common folders or common files.
Any non-reserved `@segment` is dynamically treated as an ordinary folder.

There is no code like:

```js
if (folder === "components") { ... }
if (folder === "hooks") { ... }
if (folder === "services") { ... }
```

The resolver treats every non-reserved `@segment` generically:

1. Remove `@` from the segment
2. Map to the appropriate target root
3. Done

This means creating `src/@anything/file.ts` works immediately — no source code
modification, no configuration, no registration required.

### No artificial limits

There is no Rexpo-imposed maximum number of folders, files, or nesting levels.
Practical limits are determined only by the filesystem, operating system, available
memory, CPU, and storage.

The architecture supports:
- 5000+ folders
- 5,000,000+ files
- Arbitrary nesting depth
- Arbitrary file names

### Target roots

Centralized target roots ensure consistent mapping:

- **React root:** `template/react/src` — files stay under `src/`
- **Expo root:** `template/expo` — files go directly at the template root

This is why Expo ordinary files never become `template/expo/src/services/api.ts`
— they become `template/expo/services/api.ts` instead. Expo Router reads from the
template root, not from a `src/` subdirectory.

### Central resolver

All path operations use a single central resolver located at
`script/connector/resolver/`. This is the authoritative source of truth for:

- Source classification (semantic vs. dynamic vs. ordinary)
- Target path resolution (React and Expo)
- Dynamic `@folder` handling
- Alias rewriting
- Layout relationships

Every subsystem uses this resolver:

- Full sync (`rexpo sync`)
- Single-file sync
- Watcher (create, modify, delete)
- Pull (template → root)
- Delete/cleanup
- Converter (alias rewriting)
- Layout synchronization

There is one source of truth — no subsystem creates its own folder mapping logic.

### Examples

```
src/@r/t.tsx

  React:   template/react/src/r/t.tsx
  Expo:    template/expo/r/t.tsx

src/@services/api.ts

  React:   template/react/src/services/api.ts
  Expo:    template/expo/services/api.ts

src/@foo/@bar/@baz/test.tsx

  React:   template/react/src/foo/bar/baz/test.tsx
  Expo:    template/expo/foo/bar/baz/test.tsx

src/@pages/home.tsx

  Expo:    template/expo/app/home.tsx

src/@app.tsx

  React:   template/react/src/App.tsx
  Expo:    template/expo/app/index.tsx

src/@layout.tsx

  React:   template/react/src/@layout.tsx
  Expo:    template/expo/components/root-layout.tsx
```

---

## The `script/` directory

The generator, grouped by job. Each folder has a README; `#`-subpath imports
(declared in `script/package.json`) let any file reach across folders without
climbing `../../` chains:

```js
const { syncDependencies } = require("#deps");        // script/deps/index.js
const { readBundle }       = require("#connector/[config]");
const { installEnv }       = require("#install");     // script/install/index.js
const { writeIfChanged }   = require("#io");          // script/io.js
```

| Folder | One-line job |
| --- | --- |
| `script/cli/` | the `rexpo` command and its flags |
| `script/connector/` | the route connectors, generated entries, layout routing, pull direction |
| `script/connector/resolver/` | **central path resolver** — source classification, target routing, dynamic @folder handling |
| `script/converter/` | platform macros and the web ↔ native transform |
| `script/deps/` | dependency scanning, reconciliation, `rexpo install`'s engine |
| `script/doctor/` | offline preflight checks |
| `script/install/` | `<pm> install` inside each template, with per-target env isolation |
| `script/runner/` | the pipeline: deps → sync → dev server → watchers |
| `script/support/` | project-root resolution, config loader, package-manager detection |
| `script/watcher/` | live sync + preflight checks |
| `script/authoring/` | the authoring-only macro shim (`platform.ts`) |
| `script/tools/` | standalone utilities (`expo-entry`, `export-template`) |
| `script/index.js`, `script/io.js` | pipeline entry; write-only-on-change filesystem helpers |

---

## `rexpo install`

```bash
rexpo install                        # scan src/, reconcile bundles, install
rexpo install <pkg>                  # auto-detect the target(s) and add it
rexpo install <pkg> --next           # web target only   (--web / --react)
rexpo install <pkg> --expo           # native only        (--native / --app)
rexpo install <pkg> --next --expo    # both
rexpo install <pkg>@1.2.3            # pin a version
rexpo install <pkg> --no-install     # edit manifests, skip the package manager
```

Behaviour worth knowing:

- **SDK versions are read first.** Before any installation command runs the
  tool prints the Expo/React versions declared in `package.json`
  (`[rexpo] SDKs on file …`) and resolves SDK-locked packages — `expo`,
  `react`, `react-dom`, `react-native` — from them. `latest` is never chosen
  for those; if some other package has no known version it is written with
  `latest` **and a warning naming the declared SDK**, so a pin is one command
  away.
- **Targets are isolated.** Each template installs with a freshly built
  environment: the target flags (`REXPO_TARGET`, `REXPO_TEMPLATE`,
  `REXPO_SCOPE`, `REXPO_DEPLOY`, `REXPO_FLAGS`) are dropped and `REXPO_TARGET`
  is set to the template being installed. Clearing `node_modules` therefore
  resets the flags with it, and a `--react` / `--expo` scope cannot leak
  Expo-only packages into the web install or the reverse. A package forced
  onto the wrong platform is reported rather than silently mixed.
- **Auto-detection order:** where the package is imported in `src/` (per
  platform, post-macros) → `packageMappings` → name heuristics → unknown goes
  to both targets.

---

## See it in the app

This repository is its own demo. The in-app documentation lives in the tree it
documents — a route group, a section layout and a dynamic file:

```
src/@pages/(resources)/
├── docs/
│   ├── layout.tsx      section header + nav, wraps both pages below
│   ├── index.tsx       →  /docs            what's new, route rules, examples
│   └── [topic].tsx     →  /docs/:topic     ·  native /docs/[topic]
```

```bash
pnpm dev                      # then open http://localhost:7681/docs
pnpm start                    # native: /docs and /docs/[topic]
node script/tools/check-routes.js   # self-check for the route/layout pipeline
```

The examples on that page (blog, store, this docs section) are the small
projects: folder tree on the left, the routes each one produces beside it.

---

## Documentation map

| Doc | Covers |
| --- | --- |
| [`script/README.md`](script/README.md) | the full pipeline, authoring conventions, configuration, troubleshooting |
| `script/*/README.md` | each folder's files, contracts and non-obvious choices |
| `template/react/README.md`, `template/expo/README.md` | inside the generated templates |
