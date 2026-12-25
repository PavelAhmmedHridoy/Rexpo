/**
 * watcher/check/source-dir.js — preflight check 1: src/ exists.
 *
 * The watcher routes every connector (src/@app.tsx, src/@pages/*, ...) out
 * of src/, so a root that lost its source folder has nothing routable and
 * the first thing a broken project loses is its routes. Missing src/ is a
 * hard failure; an empty one is only a warning — the user may be about to
 * create the first file.
 */

const fs = require("fs");
const path = require("path");
const { errorRed, warnYellow, okGreen } = require("../../support/log");

/** Root folder every route connector reads from. */
const SOURCE_DIR = "src";

/**
 * Check 1: src/ exists and holds at least one source file.
 *
 * @param {string} packageRoot
 * @returns {boolean} true when the check passed
 */
function checkSourceDir(packageRoot) {
  const srcDir = path.join(packageRoot, SOURCE_DIR);

  if (!fs.existsSync(srcDir)) {
    errorRed(
      `[watcher/check] FAIL: ${SOURCE_DIR}/ was not found at ${srcDir}\n` +
        `  The watcher routes every connector (${SOURCE_DIR}/@app.tsx, ${SOURCE_DIR}/@pages/*, ...) out of ${SOURCE_DIR}/.\n` +
        `  Create ${SOURCE_DIR}/@app.tsx (the app entry) to get started.`
    );
    return false;
  }

  let entries;
  try {
    entries = fs.readdirSync(srcDir);
  } catch (err) {
    errorRed(
      `[watcher/check] FAIL: ${SOURCE_DIR}/ is not readable (${err.message}).`
    );
    return false;
  }

  if (entries.length === 0) {
    warnYellow(
      `[watcher/check] WARN: ${SOURCE_DIR}/ is empty — nothing to watch yet.\n` +
        `  Add ${SOURCE_DIR}/@app.tsx to define the app entry.`
    );
  }

  okGreen(
    `[watcher/check] ok: ${SOURCE_DIR}/ exists (${entries.length} entr${
      entries.length === 1 ? "y" : "ies"
    })`
  );
  return true;
}

module.exports = { checkSourceDir, SOURCE_DIR };