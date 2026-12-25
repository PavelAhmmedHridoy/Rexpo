/**
 * connector/config/special/sync.js — the full-sync pass for specialFiles.
 *
 * Walks a target's include list, resolves each entry, and copies it into the
 * template through copy.js. One line is logged per written file, like the
 * other config copies. Malformed entries are warned and skipped (never
 * fatal), so one bad line in rexpo.config.js cannot stop the sync.
 */

const { TARGETS, includesFor, resolveEntry } = require("./entries");
const { copySpecialFile } = require("./copy");

/**
 * Sync a target's special files.
 *
 * @param {object} config - rexpo.config.js
 * @param {"react"|"expo"} template
 * @param {string} packageRoot - Project root
 * @returns {string[]} root-relative names actually written
 */
function syncSpecialFiles(config, template, packageRoot) {
  const written = [];

  for (const entry of includesFor(config, template)) {
    const resolved = resolveEntry(entry);
    if (!resolved) {
      console.warn(
        `[connector/config] [${template}] ignoring malformed specialFiles entry:`,
        entry
      );
      continue;
    }

    if (copySpecialFile(packageRoot, template, resolved)) {
      console.log(
        `[connector/config] [${template}] ${resolved.from} -> template/${template}/${resolved.to}`
      );
      written.push(resolved.from);
    }
  }

  return written;
}

module.exports = { syncSpecialFiles, TARGETS };