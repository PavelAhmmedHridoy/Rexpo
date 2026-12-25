/**
 * support/log.js — the one logging module every stage uses.
 *
 * The same four printf-style helpers were re-implemented in each folder that
 * needed them (watcher/check.js grew its own ANSI tables, every command
 * repeated the `catch -> console.error -> DEBUG stack -> return 1` dance by
 * hand). This module owns that once:
 *
 *   log.info / log.warn / log.error / log.ok   prefix-tagged messages
 *   errorRed / warnYellow / okGreen            raw color channels (check
 *                                              output keeps its exact shape)
 *   from(prefix)                               a named logger, e.g.
 *                                              from("[connector]") or
 *                                              from("[runner/dev]")
 *
 * Color follows the de-facto CLI conventions: disabled when stdout is not a
 * TTY, NO_COLOR is set, or FORCE_COLOR is 0 — so redirected logs stay
 * machine-readable.
 */

const supportsColor =
  process.stdout.isTTY && !process.env.NO_COLOR && process.env.FORCE_COLOR !== "0";

const RED = supportsColor ? "\x1b[31m" : "";
const YELLOW = supportsColor ? "\x1b[33m" : "";
const GREEN = supportsColor ? "\x1b[32m" : "";
const RESET = supportsColor ? "\x1b[0m" : "";

/** Red console.error — the failure channel. */
function errorRed(message) {
  console.error(`${RED}${message}${RESET}`);
}

/** Yellow console.log — for problems the operation can still run through. */
function warnYellow(message) {
  console.log(`${YELLOW}${message}${RESET}`);
}

/** Green console.log — for per-step pass lines. */
function okGreen(message) {
  console.log(`${GREEN}${message}${RESET}`);
}

/**
 * Build a logger tagged with one prefix.
 *
 * @param {string} prefix - e.g. "[connector/config]"
 * @returns {{info: function, warn: function, error: function, ok: function,
 *            errorRed: function, warnYellow: function, okGreen: function}}
 */
function from(prefix) {
  return {
    info: (message) => console.log(`${prefix} ${message}`),
    warn: (message) => console.warn(`${prefix} ${message}`),
    error: (message) => console.error(`${prefix} ${message}`),
    ok: (message) => console.log(`${prefix} ${message}`),
    errorRed,
    warnYellow,
    okGreen,
  };
}

/**
 * Print an error the way every entry point prints one: the message on its
 * own line, the full stack only when DEBUG is set.
 *
 * @param {string} label - prefix naming the failing module
 * @param {Error} err
 */
function reportError(label, err) {
  console.error(`${label} ${err?.message ?? err}`);
  if (process.env.DEBUG) console.error(err);
}

module.exports = {
  supportsColor,
  errorRed,
  warnYellow,
  okGreen,
  from,
  reportError,
};