/**
 * connector/config/special/entries.js — parsing the specialFiles config.
 *
 * Pure functions over rexpo.config.js's `specialFiles` block: what a target
 * includes, what it excludes, and how one include entry resolves to a
 * `{ from, to }` pair. No filesystem access lives here — this is the
 * declaration side; copy.js does the writing and live.js the watcher path.
 *
 *   specialFiles: {
 *     react: {
 *       include: [".env", { from: ".env.staging", to: ".env" }],
 *       exclude: ["metro.config.js"],
 *     },
 *     expo: { include: ["google-services.json"] },
 *   }
 *
 * An include is a root file name or a `{ from, to }` pair for a renamed copy.
 * Excludes name files the plain copy table would otherwise send — they
 * subtract from that table, never from the includes, so the two never fight.
 * An explicit `include` replaces the defaults, and `"none"` opts out.
 */

const path = require("path");

/** Root files every template gets unless the user says otherwise. */
const DOT_ENV_DEFAULTS = [".env", ".env.local"];

/** The targets specialFiles can be declared for. */
const TARGETS = ["react", "expo"];

/** Read one target's specialFiles block, tolerating a missing config. */
function targetBlock(config, template) {
  return config?.specialFiles?.[template] ?? {};
}

/**
 * The include list for a target: the user's entries, or the .env defaults
 * when they declared none. `"none"` opts out entirely.
 *
 * @param {object} config - rexpo.config.js
 * @param {"react"|"expo"} template
 * @returns {(string|{from:string,to:string})[]}
 */
function includesFor(config, template) {
  const declared = targetBlock(config, template).include;

  if (declared === "none") return [];
  if (Array.isArray(declared)) return declared;
  return [...DOT_ENV_DEFAULTS];
}

/**
 * The exclude list for a target: files that must NOT reach this template.
 *
 * @param {object} config - rexpo.config.js
 * @param {"react"|"expo"} template
 * @returns {string[]}
 */
function excludesFor(config, template) {
  const declared = targetBlock(config, template).exclude;
  return Array.isArray(declared) ? declared : [];
}

/**
 * True when a root file is excluded from a template, by name.
 * Accepts both `metro.config.js` and a template-relative path.
 *
 * @param {string} rootRel - root-relative file name or path
 * @param {string[]} excludes
 * @returns {boolean}
 */
function isExcluded(rootRel, excludes) {
  if (excludes.length === 0) return false;
  const name = path.basename(rootRel);
  return excludes.includes(name) || excludes.includes(rootRel);
}

/**
 * Resolve one include entry to a `{ from, to }` copy, relative to the root.
 * A bare string keeps its own name; `{ from, to }` renames it in the template.
 * Malformed entries resolve to null so the caller can warn and skip them.
 *
 * @param {string|{from:string,to:string}} entry
 * @returns {{from:string,to:string}|null}
 */
function resolveEntry(entry) {
  if (typeof entry === "string" && entry.trim()) {
    return { from: entry, to: entry };
  }
  if (
    entry &&
    typeof entry === "object" &&
    typeof entry.from === "string" &&
    typeof entry.to === "string"
  ) {
    return { from: entry.from, to: entry.to };
  }
  return null;
}

module.exports = {
  DOT_ENV_DEFAULTS,
  TARGETS,
  targetBlock,
  includesFor,
  excludesFor,
  isExcluded,
  resolveEntry,
};
