/**
 * Types for rexpo.config.js, referenced by its `@type` JSDoc tag so editors
 * validate and autocomplete the config.
 *
 * Mirrors the shape consumed by script/runner, script/connector and
 * script/converter — update it alongside them.
 */

/** Package manager rexpo will use inside the templates. */
export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

/** Build and transpilation targets. */
export interface DeployConfig {
  /** Transpile and sync into template/react. */
  react: boolean;
  /** Transpile and sync into template/expo. */
  expo: boolean;
}

/** Which authoring dialect the source is written in. */
export interface SourceConfig {
  /** Standard React source mode — DOM elements like `<div>` / `<p>`. */
  react: boolean;
  /** Strict React Native primitive mode — `<View>` / `<Text>` are authored directly. */
  expo: boolean;
}

/** Local development ports for the runtime hosts. */
export interface PortsConfig {
  /** Vite dev server port (template/react). */
  web: number;
  /** Expo Metro bundler port (template/expo). */
  expo: number;
}

/** Script names invoked inside each template. */
export interface ScriptsConfig {
  react: {
    dev: string;
    build: string;
    lint: string;
    preview: string;
  };
  expo: {
    start: string;
    android: string;
    ios: string;
    web: string;
    lint: string;
    doctor: string;
    startClear: string;
    startTunnel: string;
  };
}

/** Dependency reconciliation (package self-healing). */
export interface DepsConfig {
  /** Add packages imported in `scanDirs` to the root package.json bundles. */
  autoAdd: boolean;
  /** Folders searched for imports, relative to the project root. */
  scanDirs: string[];
  /**
   * Write an entry with the `latest` tag when no version can be derived from
   * the other target or from an installed copy. Left off by default so a
   * guessed range never reaches package.json.
   */
  allowUnknownVersions: boolean;
}

/**
 * One specialFiles include: a root file name, or a `{ from, to }` pair when a
 * target needs the file under a different name.
 */
export type SpecialInclude = string | { from: string; to: string };

/** Per-target special files — includes to copy, excludes to suppress. */
export interface SpecialFilesTarget {
  /**
   * Root files copied verbatim into this template. A bare string keeps its
   * name (`".env.local"`); `{ from, to }` renames it in the template.
   * Defaults to `[".env", ".env.local"]` when omitted; `"none"` opts out
   * entirely; a non-empty array replaces the defaults.
   */
  include?: SpecialInclude[] | "none";
  /**
   * Root file names this template must NOT receive — subtracted from the
   * built-in plain-copy table (`"metro.config.js"` for react,
   * `"vite.config.ts"` for expo, …).
   */
  exclude?: string[];
}

/** Files the user marks as template-specific, per target. */
export interface SpecialFilesConfig {
  react?: SpecialFilesTarget;
  expo?: SpecialFilesTarget;
}

/** Watch/AST monitor behaviour. */
export interface MonitorConfig {
  strictTypeChecking: boolean;
  autoFixImports: boolean;
  /** Per-file debounce, in milliseconds, for the live file watcher. */
  debounceMs: number;
}

/** AST package mapping rules, `web package -> native equivalent`. */
export type PackageMappings = Record<string, string>;

export interface RexpoConfig {
  source: SourceConfig;
  deploy: DeployConfig;
  ports: PortsConfig;
  package: {
    support: PackageManager;
  };
  scripts: ScriptsConfig;
  packageMappings: PackageMappings;
  deps: DepsConfig;
  monitor: MonitorConfig;
  /** Per-target special files (includes and excludes). */
  specialFiles?: SpecialFilesConfig;
}

declare const config: RexpoConfig;
export default config;
