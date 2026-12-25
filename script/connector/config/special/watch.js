/**
 * connector/config/special/watch.js — the watcher's view of specialFiles.
 *
 * Root-level dot-files (.env, …) live in no watched source folder, so the
 * ignore filter alone would never surface them. This module computes the
 * exact dot-name allowlist for a config: every dot-named include across the
 * enabled targets. The .env defaults come along through includesFor, so an
 * explicit list replaces them and `"none"` yields nothing.
 */

const path = require("path");
const { TARGETS, includesFor, resolveEntry } = require("./entries");

/**
 * @param {object} [config] - rexpo.config.js
 * @returns {Set<string>} dot-file names the watcher must let through
 */
function watchableDotNames(config) {
  const names = new Set();

  for (const template of TARGETS) {
    if (config?.deploy?.[template] === false) continue;

    for (const entry of includesFor(config, template)) {
      const resolved = resolveEntry(entry);
      if (!resolved) continue;

      const base = path.basename(resolved.from);
      if (base.startsWith(".")) names.add(base);
    }
  }

  return names;
}

module.exports = { watchableDotNames };