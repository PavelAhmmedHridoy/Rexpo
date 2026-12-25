/**
 * watcher/check/index.js — the watcher's preflight orchestrator.
 *
 * The watcher mirrors root edits into the templates in real time, so it must
 * refuse to start on a root that would produce silently-wrong output. Three
 * checks run before chokidar is armed (the same order `rexpo doctor` uses),
 * each in its own file:
 *
 *   1. source-dir.js    src/ exists and is readable
 *   2. source-mode.js   rexpo.config.js declares a source mode
 *   3. bundle-files.js  generated manifests still match the root bundle
 *
 * All checks run (not fail-fast) so one run reports every problem, but any
 * failure means the watcher does not start. Errors print red, warnings
 * yellow, pass lines green — colors come from support/log.js, which respects
 * TTY / NO_COLOR / FORCE_COLOR so redirected logs stay machine-readable.
 *
 * The former check.js was one 248-line file mixing ANSI tables with all
 * three checks; this folder keeps one concern per file and the exports
 * unchanged (`require("./check")` resolves here).
 */

const { errorRed, warnYellow, okGreen } = require("../../support/log");
const { checkSourceDir, SOURCE_DIR } = require("./source-dir");
const { checkSourceMode } = require("./source-mode");
const { checkBundleFiles } = require("./bundle-files");

/**
 * Run all preflight checks for the watcher.
 *
 * @param {object} config - merged rexpo.config.js (from loadConfig())
 * @param {string} [packageRoot]
 * @returns {boolean} true when the watcher may start
 */
function runPreflightChecks(config, packageRoot) {
  const root = packageRoot || require("../../support/paths").PACKAGE_ROOT;

  let okToStart = true;

  okToStart = checkSourceDir(root) && okToStart;
  okToStart = checkSourceMode(config, root) && okToStart;

  // Only check the templates that are actually enabled.
  for (const template of ["react", "expo"]) {
    if (!config?.deploy?.[template]) continue;
    okToStart = checkBundleFiles(template, root) && okToStart;
  }

  if (!okToStart) {
    errorRed(
      "[watcher/check] Preflight failed — the watcher did not start. Fix the errors above and re-run."
    );
  }

  return okToStart;
}

module.exports = {
  runPreflightChecks,
  checkSourceDir,
  checkSourceMode,
  checkBundleFiles,
  errorRed,
  warnYellow,
  okGreen,
  SOURCE_DIR,
};