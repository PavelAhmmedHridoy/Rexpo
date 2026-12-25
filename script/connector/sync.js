/**
 * connector/sync.js — Stage 2's full pass: run every connector once.
 *
 * The full-sync counterpart of single-file.js: each `[route].js` connector
 * gets its own guarded turn, so a route that throws (bad config entry, unwritable
 * target) is reported by name and the remaining routes still sync.
 *
 * Failures are COUNTED, not swallowed: syncConnectors returns the number of
 * connectors that failed so callers (sync command, runAll, convert) can exit
 * non-zero instead of reporting success on a half-synced project.
 */

const { loadConnectors } = require("./loader");

const PACKAGE_ROOT = require("path").resolve(__dirname, "..", "..");

/**
 * Sync files based on all loaded connectors.
 *
 * @param {object} config - rexpo.config.js
 * @param {string} [packageRoot]
 * @returns {number} how many connectors failed (0 = clean pass)
 */
function syncConnectors(config, packageRoot = PACKAGE_ROOT) {
  const connectors = loadConnectors();
  let failed = 0;

  for (const connector of connectors) {
    if (connector.enabled === false) continue;

    console.log(`[connector] Running: ${connector.name}`);

    if (typeof connector.sync !== "function") continue;

    try {
      connector.sync(config, packageRoot);
    } catch (err) {
      failed++;
      console.error(
        `[connector/${connector.name}] Unexpected error: ${err.message}`
      );
      if (process.env.DEBUG) console.error(err);
    }
  }

  if (failed > 0) {
    console.error(
      `[connector] ${failed} of ${connectors.length} connector(s) failed — output may be out of step.`
    );
  }

  return failed;
}

module.exports = { syncConnectors };