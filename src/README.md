# src/ - Source Directory

This directory contains both React-focused and Expo-focused source code.

## Structure

```
src/
├── @app.tsx              # Root app component (Expo-focused)
├── @layout.tsx           # Root layout (Expo-focused)
├── global.css            # Global styles
├── @components/          # UI components (React-focused)
│   ├── Button.tsx
│   ├── Card.tsx
│   └── Input.tsx
├── @lib/                 # Utilities (React-focused)
│   ├── api.ts
│   └── format.ts
└── @pages/               # Pages (React-focused)
    └── react-demo.tsx
```

## Target Mapping

| Source | React Target | Expo Target |
|--------|--------------|-------------|
| `@components/*` | `template/react/src/components/*` | `template/expo/components/*` |
| `@lib/*` | `template/react/src/lib/*` | `template/expo/lib/*` |
| `@pages/*` | `template/react/src/pages/*` | `template/expo/app/*` |

## React-Focused Code

The `@components/`, `@lib/`, and `@pages/` folders contain React-focused code that works for the web target. These use:
- HTML elements (`div`, `button`, `input`)
- CSS classes (Tailwind CSS)
- React hooks (`useState`, `useEffect`)
- Browser APIs (`fetch`, `localStorage`)

## Expo-Focused Code

The `@app.tsx` and `@layout.tsx` files contain Expo-focused code that works for the native target. These use:
- React Native components (`View`, `Text`, `Image`)
- Native primitives
- Expo Router (`Link`, `Slot`)

## Syncing

```bash
# Sync to React (web)
npm run sync:web

# Sync to Expo (native)
npm run sync:app

# Sync to both
npm run sync
```

## Adding New Files

Create files in the appropriate folder:

```bash
# New React component
echo "export default function NewComponent() { return <div>Hi</div>; }" > src/@components/NewComponent.tsx

# New utility
echo "export function helper() { return 'help'; }" > src/@lib/helper.ts

# New page
echo "export default function NewPage() { return <div>Page</div>; }" > src/@pages/new-page.tsx
```

Then sync to both targets.
