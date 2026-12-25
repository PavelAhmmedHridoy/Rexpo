/**
 * connector/index.js — Stage 2 (Connect): the folder's single require path.
 *
 * The mapping between the authoring root (src/) and both templates used to
 * live entirely in this file — connector discovery, per-file routing, removal
 * and the sync pass all mixed together. Each concern now has its own file:
 *
 *   loader.js       discovering the `[route].js` connectors and their
 *                   optional transform hooks
 *   sync.js         the full pass — one guarded turn per connector,
 *                   failures counted (not swallowed)
 *   single-file.js  the live path — route one changed file in, convert or
 *                   unlink it in each enabled template
 *   semantic.js     the three reserved patterns (@app, @layout, @pages)
 *   resolver/       the central path resolver (source classification,
 *                   target routing, dynamic @folder handling)
 *   config/         package.json/tsconfig bundles, plain copies, specialFiles
 *   entry/          the generated bootstrap (main.tsx / expo routes)
 *   layout/         root-shell routing per target
 *   pull/           the inverse direction (template -> root)
 *   walk.js         the shared, symlink-aware directory walk
 *
 * This file only re-exports that surface so existing `require("../connector")`
 * callers keep working, plus the process-level stdin guard and the
 * `node script/connector/index.js` direct-run entry.
 */

const { syncConnectors } = require("./sync");
const {
  syncSingleFile,
  removeSingleFile,
  relativePathFor,
} = require("./single-file");
const { getTargetPath } = require("./resolver");
const {
  loadConnectors,
  loadPatternConnectors,
  getConnectorTransform,
} = require("./loader");
const { SEMANTIC_PATTERNS, getSemanticKind } = require("./semantic");

// Prevent process crash on Termux when running in background (EIO error fix)
if (process.stdin && typeof process.stdin.on === "function") {
  process.stdin.on("error", (err) => {
    if (err.code === "EIO") return;
    console.error("stdin error:", err);
  });
}

const PACKAGE_ROOT = require("path").resolve(__dirname, "..", "..");

/**
 * Resolve target path using the central resolver.
 * Standard wrapper used across sync and single-file watcher passes.
 */
function resolveTargetPath(relativePath, template, packageRoot) {
  return getTargetPath(relativePath, template, packageRoot);
}

module.exports = {
  loadConnectors,
  loadPatternConnectors,
  getConnectorTransform,
  syncConnectors,
  syncSingleFile,
  removeSingleFile,
  relativePathFor,
  resolveTargetPath,
  SEMANTIC_PATTERNS,
  getSemanticKind,
};

// Allow `node script/connector/index.js` to run directly.
if (require.main === module) {
  try {
    const configPath = require("path").join(PACKAGE_ROOT, "rexpo.config.js");
    let config;
    try {
      config = require(configPath);
    } catch {
      config = { deploy: { react: true, expo: true } };
    }

    console.log("[connector] Starting sync...");
    const failed = syncConnectors(config);
    if (failed > 0) {
      process.exitCode = 1;
    } else {
      console.log("[connector] Done.");
    }
  } catch (err) {
    console.error(`[connector] Unexpected error: ${err.message}`);
    if (process.env.DEBUG) {
      console.error(err);
    }
    process.exitCode = 1;
  }
}
