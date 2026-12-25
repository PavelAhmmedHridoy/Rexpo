/**
 * connector/config/special/index.js — the specialFiles folder's public surface.
 *
 * Replaces the former single special.js (326 lines mixing config parsing,
 * copying, secret scanning, watcher allowlisting and live sync). Existing
 * `require("./config/special")` callers resolve here unchanged. Files:
 *
 *   entries.js  parsing specialFiles config — includes, excludes, entry
 *               resolution (pure, no fs)
 *   copy.js     copying one file into one template, both ends pinned
 *   secrets.js  the env secret-key name scanner (warn-once)
 *   sync.js     the full-sync pass over a target's includes
 *   live.js     the watcher's per-file change/remove path
 *   watch.js    the dot-name allowlist the watcher's ignore filter needs
 */

const {
  DOT_ENV_DEFAULTS,
  TARGETS,
  targetBlock,
  includesFor,
  excludesFor,
  isExcluded,
  resolveEntry,
} = require("./entries");
const { copySpecialFile } = require("./copy");
const { warnOnSecretKeys } = require("./secrets");
const { syncSpecialFiles } = require("./sync");
const { syncSpecialChange, removeSpecialChange } = require("./live");
const { watchableDotNames } = require("./watch");

module.exports = {
  DOT_ENV_DEFAULTS,
  TARGETS,
  targetBlock,
  includesFor,
  excludesFor,
  isExcluded,
  resolveEntry,
  copySpecialFile,
  warnOnSecretKeys,
  syncSpecialFiles,
  syncSpecialChange,
  removeSpecialChange,
  watchableDotNames,
};