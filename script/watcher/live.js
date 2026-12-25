/**
 * watcher/live.js — Stage 4 (Watch): arming chokidar and handling deltas.
 *
 * What to watch and what to ignore lives in ./paths.js; what a single change
 * means lives in ./mirror.js; the preflight that decides whether the root is
 * safe to mirror lives in ./check/. This file is only the wiring: create the
 * watcher, debounce per-file bursts, route each event, and report errors
 * instead of dying.
 *
 * Event routing, in order:
 *   1. specialFiles  — a root .env is not a connector route; the raw
 *                      fallback would 1:1-copy it into every template
 *                      instead of honouring the per-target { from, to }
 *                      mapping, so special sync runs first
 *   2. connectors    — route-aware single-file sync (src/@app.tsx, ...)
 *   3. raw fallback  — mirror.js copies 1:1 when no pattern matched
 *
 * Debouncing is per file: rapid saves collapse into one sync after
 * `config.monitor.debounceMs` (default 150ms, defined once in
 * support/config.js), plus chokidar's own awaitWriteFinish stability window.
 * Every event handler is wrapped so a throw logs and the watcher keeps
 * running — a transient failure must not take the live sync down.
 */

const chokidar = require("chokidar");
const path = require("path");
const { PACKAGE_ROOT } = require("../support/paths");
const { guarded } = require("../support/errors");
const { reportError } = require("../support/log");
const { runPreflightChecks } = require("./check");
const { createIgnoreFilter, getWatchPaths } = require("./paths");
const { handleChangedFile, handleRemovedFile } = require("./mirror");
const {
  syncSpecialChange,
  removeSpecialChange,
} = require("../connector/config/special");

/**
 * Create one live watcher over the project's watchable roots.
 *
 * @param {object} config - rexpo.config.js
 * @param {object} [options]
 * @param {number} [options.debounceMs] - falls back to config.monitor.debounceMs
 * @returns {import("chokidar").FSWatcher}
 */
function createLiveWatcher(config, { debounceMs } = {}) {
  // `debounceMs` no longer carries an inline default here: every caller gets
  // the value from the shared config loader (`config.monitor.debounceMs`),
  // and `150` is the single loader default in script/support/config.js.
  debounceMs = debounceMs ?? config.monitor?.debounceMs ?? 150;

  // Root-level special dot-files (.env, …) live in no watched directory, so
  // getWatchPaths points chokidar at each one that exists.
  const watchPaths = getWatchPaths(PACKAGE_ROOT, config);

  const watcher = chokidar.watch(watchPaths, {
    ignored: createIgnoreFilter(config),
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: debounceMs,
      pollInterval: 50,
    },
  });

  const debounceTimers = new Map();

  function handleChange(filePath) {
    // Debounce rapid changes per file
    clearTimeout(debounceTimers.get(filePath));
    debounceTimers.set(
      filePath,
      setTimeout(() => {
        debounceTimers.delete(filePath);
        guarded(
          "[live]",
          () => {
            if (syncSpecialChange(filePath, config, PACKAGE_ROOT)) return;
            handleChangedFile(filePath, config);
          },
          undefined
        );
      }, debounceMs)
    );
  }

  function handleUnlink(filePath) {
    guarded(
      "[live]",
      () => {
        if (removeSpecialChange(filePath, config, PACKAGE_ROOT)) return;
        handleRemovedFile(filePath, config);
      },
      undefined
    );
  }

  watcher.on("change", handleChange);
  watcher.on("add", handleChange);
  watcher.on("unlink", handleUnlink);
  watcher.on("error", (err) => {
    console.error(`[live] watch error: ${err.message}`);
  });

  console.log(
    `[live] Watching ${watchPaths
      .map((p) => path.relative(PACKAGE_ROOT, p) || ".")
      .join(", ")} -> syncing changes to enabled templates (like nodemon)...`
  );

  return watcher;
}

/** nodemon-flavored alias. */
const watchLive = createLiveWatcher;

/**
 * Start a live watcher after the preflight checks pass.
 *
 * Preflight before arming chokidar: a root whose templates are out of step
 * with their bundles would be mirrored anyway, just silently wrong.
 *
 * @param {object} config - rexpo.config.js
 * @param {object} [options]
 * @returns {import("chokidar").FSWatcher[]} one watcher, or [] when refused
 */
function startLiveWatchers(config, options = {}) {
  if (!config.deploy?.react && !config.deploy?.expo) return [];

  if (!runPreflightChecks(config, PACKAGE_ROOT)) {
    return [];
  }

  return [createLiveWatcher(config, { debounceMs: options.debounceMs ?? config.monitor?.debounceMs })];
}

module.exports = { createLiveWatcher, watchLive, startLiveWatchers };