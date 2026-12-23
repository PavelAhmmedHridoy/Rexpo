# src/ — Authoring Source

This is where you write your app. All files here are transpiled into two independent projects:

- `template/react` — Vite + React + Tailwind CSS v4 (web)
- `template/expo` — Expo Router + NativeWind (native)

## Dynamic @folder System

Rexpo uses a dynamic `@folder` convention. Any folder whose name begins with `@` is automatically mirrored into both templates with the `@` removed.

### Reserved Semantic Constructs

Only these `@` names have special meaning:

| Source File/Folder | React Target | Expo Target |
| --- | --- | --- |
| `@app.tsx` | `template/react/src/App.tsx` | `template/expo/app/index.tsx` |
| `@layout.tsx` | `template/react/src/@layout.tsx` | `template/expo/components/root-layout.tsx` |
| `@pages/...` | `template/react/src/pages/...` | `template/expo/app/...` |

**Everything else beginning with `@` is an ordinary dynamic folder** — no registry, no configuration, no special-casing.

### Dynamic @folder Examples

```typescript
// src/@components/Button.tsx
// → React: template/react/src/components/Button.tsx
// → Expo:  template/expo/components/Button.tsx

// src/@services/api.ts
// → React: template/react/src/services/api.ts
// → Expo:  template/expo/services/api.ts

// src/@hooks/useAuth.ts
// → React: template/react/src/hooks/useAuth.ts
// → Expo:  template/expo/hooks/useAuth.ts

// src/@r/t.tsx  (arbitrary name works!)
// → React: template/react/src/r/t.tsx
// → Expo:  template/expo/r/t.tsx
```

### Nested Dynamic Folders

Nested `@` folders work automatically at any depth:

```typescript
// src/@foo/@bar/@baz/test.tsx
// → React: template/react/src/foo/bar/baz/test.tsx
// → Expo:  template/expo/foo/bar/baz/test.tsx
```

Each `@` segment is stripped, folder structure preserved.

### No Common Folder Registry

Rexpo does **not** maintain a predefined list of common folders. Any non-reserved `@segment` is dynamically treated as an ordinary folder.

Creating `src/@anything/file.ts` works immediately — no source code modification, no configuration, no registration required.

### Target Roots

- **React root:** `template/react/src` — files stay under `src/`
- **Expo root:** `template/expo` — files go directly at template root (NO `src/` subdirectory)

This is why Expo ordinary files never become `template/expo/src/services/api.ts` — they become `template/expo/services/api.ts` instead.

## File Structure

```
src/
├── @app.tsx              # Root app component (semantic)
├── @layout.tsx           # Root layout shell (semantic)
├── global.css            # Global stylesheet
├── @components/          # UI components (dynamic @folder)
│   ├── RexpoLogo.tsx
│   └── DocBits.tsx
├── @lib/                 # Utility libraries (dynamic @folder)
│   ├── format.ts
│   ├── navigate.ts
│   └── route-param.ts
└── @pages/               # Page routes (semantic)
    ├── (resources)/      # Route group (parentheses = no URL segment)
    │   ├── docs/
    │   │   ├── layout.tsx
    │   │   ├── index.tsx
    │   │   └── [topic].tsx
    │   └── example/
    │       ├── layout.tsx
    │       ├── index.tsx
    │       ├── clock.tsx
    │       ├── light.tsx
    │       ├── native.tsx
    │       ├── todo.tsx
    │       └── tree.tsx
    └── example/          # (also here for direct examples)
```

## Platform Macros

Use `useWeb`, `useApp`, `classWeb`, `classApp` from `script/authoring/platform` for platform-specific code:

```typescript
import { useWeb, useApp, classWeb, classApp } from "script/authoring/platform";

export default function Screen() {
  useWeb(() => { document.title = "My App"; });
  useApp(() => { Haptics.selectionAsync(); });

  return (
    <div className={`panel ${classWeb("hover:border-slate-700")} ${classApp("min-h-11")}`}>
      Hello
      {useWeb(() => <a href="/todos">Todos</a>)}
      {useApp(() => <NativeOnly />)}
    </div>
  );
}
```

## Aliases

Use `@/` to import from the source root:

```typescript
import { format } from "@/lib/format";        // src/lib/format
import { Button } from "@/components/Button"; // src/@components/Button
import { api } from "@/services/api";         // src/@services/api (works automatically!)
```

The `@/` alias is configured in `tsconfig.json` and `vite.config.ts` — no per-folder mapping needed.

## Scalability

There is **no Rexpo-imposed limit** on:
- Number of folders
- Number of files
- Nesting depth
- Number of routes
- Number of components/hooks/services

Practical limits are determined only by your filesystem, OS, memory, CPU, and storage.

Rexpo itself must not impose artificial limits. The architecture supports:
- 5000+ folders
- 5,000,000+ files
- Arbitrary nesting depth

---

**Key principle:** Only `@app`, `@pages`, and `@layout` are reserved. Everything else is dynamic.
