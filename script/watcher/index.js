#!/usr/bin/env node
/**
 * script/watcher/index.js — Stage 4 (Watch): the folder's single require path.
 *
 * The live-watch logic used to live entirely in this file (its doc comment
 * had degraded to empty blocks along the way). Each concern now has a file:
 *
 *   live.js      arming chokidar — debounce, event routing, error guards
 *   paths.js     what to watch and what to ignore (config-aware filter)
 *   mirror.js    what one changed or removed root file does to a template
 *   check/       the preflight that decides whether the root is safe to sync
 *
 * This file only re-exports that surface (runner and converter call
 * `startWatchers`), plus the `node script/watcher/index.js` direct-run entry.
 */

const { loadConfig } = require("../support/config");
const { reportError } = require("../support/log");
const {
  createLiveWatcher,
  watchLive,
  startLiveWatchers,
} = require("./live");
const {
  isDynamicRoute,
  isIgnored,
  createIgnoreFilter,
  enabledTemplateDirs,
  getWatchPaths,
  DYNAMIC_ROUTE_RE,
  WATCHABLE_EXT,
  WATCHABLE_DOT_NAMES,
} = require("./paths");
const {
  handleChangedFile,
  handleRemovedFile,
  rawSyncToTemplate,
  rawRemoveFromTemplate,
} = require("./mirror");

/** `createWatcher` — the name script/runner/index.js calls. */
function createWatcher(config, options = {}) {
  return createLiveWatcher(config, {
    debounceMs: options.debounceMs ?? config.monitor?.debounceMs,
  });
}

/** `startWatchers` — the name script/runner/index.js calls. */
function startWatchers(config) {
  return startLiveWatchers(config);
}

module.exports = {
  createWatcher,
  startWatchers,
  createLiveWatcher,
  startLiveWatchers,
  watchLive,
  // Re-exported from ./paths and ./mirror — single source of truth.
  isDynamicRoute,
  isIgnored,
  createIgnoreFilter,
  enabledTemplateDirs,
  getWatchPaths,
  handleChangedFile,
  handleRemovedFile,
  rawSyncToTemplate,
  rawRemoveFromTemplate,
  DYNAMIC_ROUTE_RE,
  WATCHABLE_EXT,
  WATCHABLE_DOT_NAMES,
};

// Allow `node script/watcher/index.js` to run directly.
if (require.main === module) {
  try {
    console.log("[watcher] Starting file watchers...");
    const watchers = startWatchers(loadConfig());

    if (watchers.length === 0) {
      // Preflight refused — the errors are already on screen; exit non-zero
      // so a script wrapping this call notices.
      process.exitCode = 1;
    }

    process.on("SIGINT", () => {
      console.log("\n[watcher] Stopping watchers...");
      watchers.forEach((w) => w.close());
      process.exit(0);
    });
  } catch (err) {
    reportError("[watcher] Unexpected error:", err);
    process.exitCode = 1;
  }
}