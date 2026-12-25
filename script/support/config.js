/**
 * config.js — the one place that reads rexpo.config.js.
 *
 * `rexpo.config.js` is the source of truth for `ports.web` / `ports.expo` and
 * `monitor.debounceMs`. This module returns that merged config to every caller:
 *   - `loadConfig()` merges the user config over a single loader default, so
 *     the port and timeout values live in exactly one place: rexpo.config.js.
 *   - The loader default is only used when rexpo.config.js is missing or
 *     unreadable; every runtime caller reads from rexpo.config.js.
 *
 * The two values callers actually need are:
 *   - `config.ports.web`  Vite dev server port
 *   - `config.ports.expo` Expo Metro bundler port
 *   - `config.monitor.debounceMs`  per-file watcher debounce, in ms
 */

const path = require("path");
const { PACKAGE_ROOT } = require("./paths");

/**
 * The shared default values that rexpo.config.js supplies.
 *
 * Keep these in exact sync with rexpo.config.js:
 *   - ports.web   7681  (Vite dev server)
 *   - ports.expo  8081  (Expo Metro bundler)
 *   - monitor.debounceMs  150 (live watcher debounce)
 */
const DEFAULT_CONFIG = {
  ports: { web: 7681, expo: 8081 },
  monitor: { debounceMs: 150 },
};

/**
 * Read rexpo.config.js from `packageRoot`, merged over DEFAULT_CONFIG so call
 * sites can dereference `config.ports.web` without a second guess at defaults.
 *
 * @param {string} [packageRoot]
 * @returns {object}
 */
function loadConfig(packageRoot = PACKAGE_ROOT) {
  try {
    const loaded = require(path.join(packageRoot, "rexpo.config.js"));
    return { ...DEFAULT_CONFIG, ...(loaded ?? {}) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

module.exports = { loadConfig, DEFAULT_CONFIG };
