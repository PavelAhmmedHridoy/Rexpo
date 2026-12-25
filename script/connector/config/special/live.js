/**
 * connector/config/special/live.js — the watcher's change/remove path.
 *
 * Counterparts of sync.js for one changed or deleted root file: copy it into
 * every enabled target that includes it, under that target's configured
 * name, or remove the copies it had. The watcher runs this BEFORE the
 * route connectors, because their raw fallback would copy the file 1:1 into
 * every template instead of honouring `{ from, to }`.
 */

const fs = require("fs");
const path = require("path");
const { TARGETS, includesFor, resolveEntry } = require("./entries");
const { copySpecialFile } = require("./copy");

/** Normalize an absolute path to a root-relative one; null when outside. */
function toRootRel(absPath, packageRoot) {
  const rootRel = path.relative(packageRoot, absPath).split(path.sep).join("/");
  if (!rootRel || rootRel.startsWith("..")) return null;
  return rootRel;
}

/**
 * Live counterpart of syncSpecialFiles for one changed root file.
 *
 * @param {string} absPath - the changed root file (absolute)
 * @param {object} config - rexpo.config.js
 * @param {string} packageRoot - Project root
 * @returns {boolean} true when the file is a special include somewhere
 */
function syncSpecialChange(absPath, config, packageRoot) {
  const rootRel = toRootRel(absPath, packageRoot);
  if (rootRel === null) return false;

  let handled = false;

  for (const template of TARGETS) {
    if (config?.deploy?.[template] === false) continue;

    for (const entry of includesFor(config, template)) {
      const resolved = resolveEntry(entry);
      if (!resolved || resolved.from !== rootRel) continue;

      if (copySpecialFile(packageRoot, template, resolved)) {
        console.log(
          `[live/special] [${template}] ${resolved.from} -> template/${template}/${resolved.to}`
        );
      }
      handled = true;
    }
  }

  return handled;
}

/**
 * Live counterpart for a deleted root file: remove the copies it had in the
 * templates, mirroring syncSpecialChange's routing. Removal failures are
 * logged and skipped — a locked file on Windows must not kill the watcher.
 *
 * @param {string} absPath - the deleted root file (absolute)
 * @param {object} config - rexpo.config.js
 * @param {string} packageRoot - Project root
 * @returns {boolean} true when the file was a special include somewhere
 */
function removeSpecialChange(absPath, config, packageRoot) {
  const rootRel = toRootRel(absPath, packageRoot);
  if (rootRel === null) return false;

  let handled = false;

  for (const template of TARGETS) {
    if (config?.deploy?.[template] === false) continue;

    for (const entry of includesFor(config, template)) {
      const resolved = resolveEntry(entry);
      if (!resolved || resolved.from !== rootRel) continue;

      const dest = path.join(packageRoot, "template", template, resolved.to);
      try {
        if (fs.existsSync(dest)) {
          fs.unlinkSync(dest);
          console.log(
            `[live/special] [${template}] removed template/${template}/${resolved.to}`
          );
        }
      } catch (err) {
        console.error(
          `[live/special] failed to remove template/${template}/${resolved.to}: ${err.message}`
        );
      }
      handled = true;
    }
  }

  return handled;
}

module.exports = { syncSpecialChange, removeSpecialChange };