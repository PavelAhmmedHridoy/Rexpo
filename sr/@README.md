# Dynamic @folder System - Quick Reference

This directory demonstrates Rexpo's dynamic @folder system.

## What Works

**ANY folder name starting with `@` works automatically** (except reserved names).

### Reserved Names (semantic meaning)
- `@app.tsx` - Root app component
- `@layout.tsx` - Root layout shell  
- `@pages/` - Page routes

### Dynamic Folders (work automatically)

These folders all work the same way - no registry, no configuration:

```
@components/     → UI components
@lib/            → Utility libraries
@services/       → API services (this folder!)
@hooks/          → Custom hooks
@utils/          → Helper functions
@styles/         → Style definitions
@custom/         → Your custom folder (works!)
@foo/            → Another custom folder (works!)
@bar/@baz/       → Nested folders (work!)
@ANY_NEW_FOLDER/ → Literally any name (works!)
```

## How to Create a New @folder

```bash
# 1. Create the folder
mkdir src/@my-folder

# 2. Add a file (required - empty folders don't sync)
echo "export const test = 'works!'" > src/@my-folder/index.ts

# 3. Sync to templates
npm run sync:web
npm run sync:app

# 4. Verify
ls template/react/src/my-folder/
ls template/expo/my-folder/
```

## Why It Works

The resolver treats every non-reserved `@segment` generically:

1. Detect `@` prefix: `@services/api.ts`
2. Check if reserved: `@services` is NOT `@app`, `@layout`, or `@pages` → dynamic
3. Strip `@`: `services/api.ts`
4. Map to targets:
   - React: `template/react/src/services/api.ts`
   - Expo: `template/expo/services/api.ts`

## Current Folders in This Project

| Folder | Purpose | Example Files |
| --- | --- | --- |
| `@app.tsx` | Root component (semantic) | - |
| `@layout.tsx` | Root layout (semantic) | - |
| `@pages/` | Routes (semantic) | docs/, example/ |
| `@components/` | UI components | RexpoLogo.tsx, DocBits.tsx |
| `@lib/` | Utilities | format.ts, navigate.ts, route-param.ts |
| `@services/` | Services | api.ts |
| `@custom/` | Custom demo | arbitrary-file.ts |
| `@foo/` | Nested demo | @bar/@baz/nested-file.ts |
| `@ANY_NEW_FOLDER/` | Example folder | README.md |

## Platform-Specific Code

Use macros from `script/authoring/platform`:

```typescript
import { useWeb, useApp } from "script/authoring/platform";

export function myFunction() {
  useWeb(() => {
    // Web-only code
    document.title = "My App";
  });

  useApp(() => {
    // Native-only code
    Haptics.selectionAsync();
  });
}
```

## Import Aliases

Use `@/` to import from source root:

```typescript
import { api } from "@/services/api";
import { format } from "@/lib/format";
import { Button } from "@/components/Button";
```

## No Limits

- No maximum folder count
- No maximum file count  
- No maximum nesting depth
- No common folder registry
- No common file registry

Only your filesystem is the limit. Create as many @folders as you need.

---

**Remember:** Only `@app`, `@pages`, and `@layout` are reserved.
