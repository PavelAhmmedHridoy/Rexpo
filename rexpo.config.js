/** @type {import('./types/rexpo-config').RexpoConfig} */
module.exports = {
  // Source parsing options
  source: {
    react: false,   // Standard React source mode (DOM HTML elements)
    expo: true    // Strict React Native primitives mode (View, Text)
  },

  // Active build and transpilation targets
  deploy: {
    react: true,   // Transpile and sync into .rexpo/web
    expo: true     // Transpile and sync into .rexpo/mobile
  },

  // Local development ports for runtime hosts
  ports: {
    web: 7681,     // Vite dev server port
    expo: 8081     // Expo Metro bundler port
  },
  package: {
    support: "pnpm"    // npm, pnpm, yarn, bun
  },

  // Script definitions per target (driven by deploy flags)
  scripts: {
    react: {
      dev: "dev",          // command to run in template/react
      build: "build",
      lint: "lint",
      preview: "preview"
    },
    expo: {
      start: "start",      // command to run in template/expo
      android: "android",
      ios: "ios",
      web: "web",
      lint: "lint",
      doctor: "doctor",
      startClear: "start:clear",
      startTunnel: "start:tunnel"
    }
  },

  // AST Package mapping rules (Web package -> Mobile native equivalent)
  // Applied to the expo target when reconciling dependencies, so importing a
  // web package adds its native equivalent instead of the web build.
  packageMappings: {
    '@clerk/clerk-react': '@clerk/clerk-expo',
    'react-router-dom': 'expo-router',
    'framer-motion': 'moti',
    'lucide-react': 'lucide-react-native',
    'react-helmet-async': 'expo-head'
  },

  // Special files, per target — copied verbatim into the template that needs
  // them, never into the one that does not. This is where a Metro config stays
  // out of the web template and a Vite config stays out of the native one.
  //
  //   include: root files to copy in. A bare string keeps its name; a
  //            { from, to } pair renames it in the template. Omitted means the
  //            two files every template needs — [".env", ".env.local"];
  //            "none" opts out entirely; a non-empty array replaces the
  //            defaults.
  //   exclude: file names the template must NOT receive, subtracted from the
  //            built-in copy table (index.html, vite.config.ts, metro.config.js,
  //            app.json, babel.config.js, tailwind.config.js, ...).
  specialFiles: {
    react: {
      include: [".env", ".env.local"],   // or "none", or [{ from: ".env.staging", to: ".env" }]
      exclude: []                        // e.g. ["eslint.config.js"] to keep it out
    },
    expo: {
      include: [".env", ".env.local"],
      exclude: []                        // e.g. ["tailwind.config.js"] if NativeWind needs none
    }
  },

  // Dependency reconciliation (package self-healing)
  deps: {
    autoAdd: true,             // add packages imported in scanDirs to the bundles
    scanDirs: ["src"],         // folders searched for imports, relative to the root
    allowUnknownVersions: false // never write an unresolvable version by guessing
  },

  // Monitor and AST transformer settings
  monitor: {
    strictTypeChecking: true,
    autoFixImports: true,
    debounceMs: 150
  }
};
