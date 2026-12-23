# src/@components/ — UI Components

This is a **dynamic @folder** — one of many possible arbitrary folders in the src/ tree.

## What It Is

A folder for reusable UI components that are used across multiple pages/screens.

## Dynamic @folder Behavior

This folder is **NOT** special-cased. It works because of the generic dynamic @folder algorithm:

1. The `@` prefix is detected
2. Since `@components` is not `@app`, `@layout`, or `@pages`, it's treated as an ordinary dynamic folder
3. The `@` is stripped: `@components/Button.tsx` → `components/Button.tsx`
4. Mapped to target roots:
   - React: `template/react/src/components/Button.tsx`
   - Expo: `template/expo/components/Button.tsx`

**Any other name would work the same way:**
- `src/@ui/Button.tsx` → `template/react/src/ui/Button.tsx`
- `src/@widgets/Card.tsx` → `template/react/src/widgets/Card.tsx`
- `src/@atoms/Input.tsx` → `template/react/src/atoms/Input.tsx`

No registry. No configuration. No special-casing.

## Current Files

| File | Purpose |
| --- | --- |
| `RexpoLogo.tsx` | Rexpo logo component (uses Svg — native-only) |
| `DocBits.tsx` | Documentation component |

## Adding New Components

Just create a new file — no registration needed:

```bash
# This works immediately:
touch src/@components/Card.tsx
touch src/@components/Header.tsx
touch src/@components/Footer.tsx
```

Each new file is automatically:
- Synced to `template/react/src/components/` on web sync
- Synced to `template/expo/components/` on native sync
- Converted appropriately (platform macros resolved, imports rewritten)

## Platform-Specific Components

Use platform macros for components that differ between web and native:

```typescript
import { useWeb, useApp } from "script/authoring/platform";

export function Button({ children, ...props }) {
  useWeb {
    import WebButton from "./WebButton";
    return <WebButton {...props}>{children}</WebButton>;
  }

  useApp {
    import NativeButton from "./NativeButton";
    return <NativeButton {...props}>{children}</NativeButton>;
  }
}
```

## Import Aliases

From other source files, import using the `@/` alias:

```typescript
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
```

This works because:
1. `@/` maps to `src/`
2. The converter rewrites `@/components/Button` → `./components/Button` (React) or `../components/Button` (Expo, depending on depth)

## Scalability

No limits on:
- Number of component files
- Folder nesting (e.g., `@components/forms/inputs/TextField.tsx`)
- File naming (any name works)

Create as many components as you need. The architecture handles arbitrary scale.
