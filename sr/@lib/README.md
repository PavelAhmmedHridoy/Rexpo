# src/@lib/ — Library / Utility Code

This is a **dynamic @folder** for utility functions, helpers, and shared logic.

## What It Is

A folder for non-UI code that's shared across the app:
- Formatters (dates, numbers, strings)
- Navigation helpers
- Route parameter parsing
- API clients
- Constants
- Hooks (if not in a separate `@hooks/` folder)

## Dynamic @folder Behavior

Like all non-reserved `@folders`, this works automatically:

```typescript
// src/@lib/format.ts
// → React: template/react/src/lib/format.ts
// → Expo:  template/expo/lib/format.ts
```

**The algorithm:**
1. Detect `@` prefix: `@lib/format.ts`
2. Check if it's reserved: `@lib` is NOT `@app`, `@layout`, or `@pages` → it's dynamic
3. Strip `@`: `lib/format.ts`
4. Map to targets:
   - React: `template/react/src/lib/format.ts`
   - Expo: `template/expo/lib/format.ts`

**Any name works:**
- `src/@utils/helper.ts` → `template/react/src/utils/helper.ts`
- `src/@helpers/format.ts` → `template/react/src/helpers/format.ts`
- `src/@services/api.ts` → `template/react/src/services/api.ts`

No registry. No configuration. Create a new folder and it works.

## Current Files

| File | Purpose |
| --- | --- |
| `format.ts` | Formatting utilities |
| `navigate.ts` | Navigation helpers |
| `route-param.ts` | Route parameter parsing (uses Record — native-only type) |

## Adding New Files

Just create the file:

```bash
# Works immediately:
touch src/@lib/api-client.ts
touch src/@lib/constants.ts
touch src/@lib/utils.ts
```

## Platform-Specific Code

Use platform macros for code that differs:

```typescript
import { useWeb, useApp } from "script/authoring/platform";

export async function fetchData(url: string) {
  const response = useWeb(() => fetch(url)) ?? useApp(() => { /* fetch native */ });
  return response.json();
}
```

## Import Aliases

From anywhere in `src/`:

```typescript
import { formatDate } from "@/lib/format";
import { navigate } from "@/lib/navigate";
```

The `@/` alias + dynamic @folder resolution handles the rest.

## Scalability

No limits. Create as many utility files as needed:
- Flat: `@lib/helper1.ts`, `@lib/helper2.ts`, ...
- Nested: `@lib/format/date.ts`, `@lib/format/number.ts`, `@lib/validation/*`

The architecture supports millions of files — only your filesystem is the limit.
