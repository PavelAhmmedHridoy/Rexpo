# src/@services/ — Service Layer

This is a **dynamic @folder** for service-layer code: API clients, data fetching, business logic services, etc.

## What It Is

A folder for services that handle:
- API calls / data fetching
- Business logic
- State management (if not using @hooks/)
- External integrations

## Dynamic @folder Behavior

This folder is NOT special-cased. It works because of the generic dynamic @folder algorithm:

1. The `@` prefix is detected: `@services/api.ts`
2. Since `@services` is not `@app`, `@layout`, or `@pages`, it's treated as an ordinary dynamic folder
3. The `@` is stripped: `@services/api.ts` → `services/api.ts`
4. Mapped to target roots:
   - React: `template/react/src/services/api.ts`
   - Expo: `template/expo/services/api.ts`

**Any other name would work the same way:**
- `src/@api/users.ts` → `template/react/src/api/users.ts`
- `src/@data/fetcher.ts` → `template/react/src/data/fetcher.ts`
- `src/@store/user-store.ts` → `template/react/src/store/user-store.ts`

No registry. No configuration. No special-casing.

## Current Files

| File | Purpose |
| --- | --- |
| `api.ts` | Example API service with fetch helpers and platform-specific logging |

## Adding New Services

Just create a new file — no registration needed:

```bash
# This works immediately:
touch src/@services/auth.ts
touch src/@services/user-service.ts
touch src/@services/product-api.ts
```

Each new file is automatically:
- Synced to `template/react/src/services/` on web sync
- Synced to `template/expo/services/api.ts` on native sync

## Platform-Specific Services

Use platform macros for services that differ between web and native:

```typescript
import { useWeb, useApp } from "script/authoring/platform";

export async function login(credentials: Credentials) {
  // Web: use fetch
  const webResult = useWeb(() => fetch("/api/login", { method: "POST" }));
  
  // Native: use Expo's fetch or SecureStore
  const nativeResult = useApp(() => {
    // Native implementation
  });
  
  return webResult ?? nativeResult;
}
```

## Import Aliases

From other source files, import using the `@/` alias:

```typescript
import { fetchUsers } from "@/services/api";
import { authenticate } from "@/services/auth";
```

This works because:
1. `@/` maps to `src/`
2. The converter rewrites `@/services/api` → `./services/api` (React) or `./services/api` (Expo, since Expo root is at template/expo/)

## Why @services and not just services?

The `@` prefix tells Rexpo to:
1. Strip the `@` when mapping to templates
2. Keep the folder name as-is (just without `@`)

Without the `@`, you'd have to put files in `src/services/` and they'd sync to `template/react/src/services/` (React) but `template/expo/services/` (Expo) — which is the same result.

The `@` prefix is a convention that helps distinguish:
- **Source folders** (what you author): `@components/`, `@services/`, `@lib/`, etc.
- **Generated output** (what Rexpo creates): `components/`, `services/`, `lib/`, etc.

## Scalability

No limits on:
- Number of service files
- Folder nesting (e.g., `@services/api/users.ts`, `@services/api/products.ts`)
- File naming (any name works)

Create as many services as you need. The architecture handles arbitrary scale.

---

**Key principle:** Only `@app`, `@pages`, and `@layout` are reserved. `@services` is just another dynamic folder.
