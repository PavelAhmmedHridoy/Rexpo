import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  // Static assets live in assets/ (synced from the project's root assets/
  // folder) instead of Vite's default public/, so both templates use the
  // same folder name for the same purpose. Served from the site root exactly
  // as public/ was — e.g. assets/images/favicon.png -> /images/favicon.png.
  publicDir: 'assets',

  // One wildcard alias, mirroring tsconfig's `"@/*": ["./src/*"]`:
  // `@/services`, `@/utils` or any folder created later resolve with no
  // per-folder entry here. Vite does not read tsconfig paths itself, so this
  // list stays in step with tsconfig.app.json.
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@root': path.resolve(__dirname, '.'),
    },
  },
})