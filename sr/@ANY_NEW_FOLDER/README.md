# Creating New @folders

This is an example showing that ANY `@folder` name works automatically.

## How to Create a New @folder

1. Create the folder: `mkdir src/@my-new-folder`
2. Add at least one file: `touch src/@my-new-folder/index.ts`
3. Run sync: `npm run sync:app` or `npm run sync:web`

That's it! No registration. No configuration. No code changes.

## Why It Works

The dynamic @folder system treats every non-reserved `@segment` the same way:

1. Strip the `@`: `@my-new-folder/file.ts` → `my-new-folder/file.ts`
2. Map to React: `template/react/src/my-new-folder/file.ts`
3. Map to Expo: `template/expo/my-new-folder/file.ts`

The only reserved names are:
- `@app` (semantic - root app component)
- `@layout` (semantic - root layout shell)
- `@pages` (semantic - page routes)

Everything else is dynamic.

## Examples of Working @folders

- `@components/` - UI components
- `@lib/` - Utilities
- `@services/` - API services
- `@hooks/` - Custom hooks
- `@utils/` - Helper functions
- `@styles/` - Style definitions
- `@custom/` - Your custom folder (this works!)
- `@foo/` - Another custom folder (works!)
- `@bar/@baz/` - Nested custom folders (work!)

All of these work without any registry, configuration, or special-casing.

## Important Notes

1. **Empty folders don't sync** - Add at least one file
2. **File extensions matter** - Use `.ts`, `.tsx`, `.js`, `.jsx`, `.css` for syncing
3. **Platform macros work** - Use `useWeb`/`useApp` from `script/authoring/platform`
4. **Imports use @/** - From other files: `import { x } from "@/my-new-folder/file"`

## Quick Test

To test a new folder:

```bash
# Create folder and file
mkdir -p src/@test-folder
echo "export const test = 'works!'" > src/@test-folder/index.ts

# Sync to both targets
npm run sync:web
npm run sync:app

# Verify it exists
ls template/react/src/test-folder/
ls template/expo/test-folder/
```

If you see the file in both locations, it works!

---

**Remember:** Only `@app`, `@pages`, and `@layout` are reserved. Everything else is dynamic.
