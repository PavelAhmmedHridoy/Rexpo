/**
 * watcher/check/source-mode.js — preflight check 2: a source mode is set.
 *
 * The converter's transform passes key off `source.react` / `source.expo`:
 * with neither set, no HTML->RN rewrite runs and native builds break at
 * runtime, not at compile time — the worst kind of failure to catch late.
 *
 * A missing rexpo.config.js falls back to the built-in defaults (both
 * enabled) and is a warning, not an error: defaults keep the tool usable,
 * not worth failing over.
 */

const fs = require("fs");
const path = require("path");
const { errorRed, warnYellow, okGreen } = require("../../support/log");

/**
 * Check 2: rexpo.config.js declares a source mode.
 *
 * @param {object} config - merged rexpo.config.js
 * @param {string} packageRoot
 * @returns {boolean} true when a usable source mode is configured
 */
function checkSourceMode(config, packageRoot) {
  const configPath = path.join(packageRoot, "rexpo.config.js");

  if (!fs.existsSync(configPath)) {
    warnYellow(
      "[watcher/check] WARN: rexpo.config.js not found — using built-in defaults.\n" +
        "  Expected at the project root; defaults enable source.react."
    );
    return true;
  }

  const source = config?.source;
  if (!source || typeof source !== "object") {
    errorRed(
      "[watcher/check] FAIL: rexpo.config.js is missing the `source` block.\n" +
        '  Expected e.g. `source: { react: true, expo: false }` — the converters\n' +
        "  choose their AST pass from these flags."
    );
    return false;
  }

  if (source.react !== true && source.expo !== true) {
    errorRed(
      "[watcher/check] FAIL: no source mode enabled in rexpo.config.js.\n" +
        "  Set `source.react: true` (standard React/DOM authoring) or\n" +
        "  `source.expo: true` (strict React Native primitives authoring).\n" +
        "  With neither, `<div>` and friends would reach Metro untransformed."
    );
    return false;
  }

  const mode = source.expo
    ? "expo (strict RN primitives)"
    : "react (DOM authoring)";
  okGreen(`[watcher/check] ok: source mode = ${mode}`);
  return true;
}

module.exports = { checkSourceMode };