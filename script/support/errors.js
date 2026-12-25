/**
 * support/errors.js — safe error isolation for every module.
 *
 * The pipeline's failure mode used to be "catch and continue": connectors
 * swallowed per-route errors, commands discarded return codes, and nothing
 * listened for an unhandled rejection — so a half-synced project exited 0 and
 * a mid-write crash produced no diagnosis. This module is the shared shape
 * every module wraps itself in:
 *
 *   guarded(label, fn, fallback)   run fn; on throw, log one clean line
 *                        (stack only under DEBUG) and return the fallback
 *                        exit code instead of letting the process die
 *                        mid-write
 *   command(name, fn, fallback)    the CLI variant: returns fn's own exit
 *                        code on success, `fallback` (1 by default) on
 *                        throw — expo:update passes 2 because its contract
 *                        reserves 2 for errors
 *   installProcessGuards()  last-resort handlers so an unhandled rejection
 *                        exits non-zero with a diagnosis (installed once by
 *                        each entry point)
 *
 * The rule everywhere: a failure in one file must be visible and must set a
 * non-zero exit code — never silently skipped, never left half-applied
 * without a message saying which step broke.
 */

const { reportError } = require("./log");

/** Exit code guarded() returns when its function throws. */
const GUARDED_EXIT = 1;

/**
 * Run `fn`, isolating any throw to a single labeled log line.
 *
 * @param {string} label - prefix naming the module, e.g. "[connector/pages]"
 * @param {function} fn
 * @param {*} [fallback] - value returned on failure (default: GUARDED_EXIT)
 * @returns {*} fn's result, or `fallback` when it threw
 */
function guarded(label, fn, fallback = GUARDED_EXIT) {
  try {
    return fn();
  } catch (err) {
    reportError(label, err);
    return fallback;
  }
}

/**
 * CLI-command variant of guarded(): success passes fn's own exit code through,
 * failure logs and returns `fallback`.
 *
 * @param {string} label - prefix naming the command
 * @param {function(): number} fn
 * @param {number} [fallback] - exit code when fn throws (default: 1)
 * @returns {number} exit code
 */
function command(label, fn, fallback = 1) {
  try {
    return fn();
  } catch (err) {
    reportError(label, err);
    return fallback;
  }
}

/**
 * Install the last-resort process handlers, once per entry point.
 *
 * - unhandledRejection: log + exit 1 — the process survived the throw, so the
 *   exit code must be set explicitly or the CLI reports success.
 * - uncaughtException: log + exit(1) — state (files mid-write) is unknown
 *   after an uncaught throw; continuing could leave corrupted output.
 *
 * @param {string} [label] - prefix for messages, e.g. "[script/src/index]"
 */
function installProcessGuards(label = "[rexpo]") {
  process.on("unhandledRejection", (err) => {
    reportError(`${label} unhandled rejection:`, err);
    process.exitCode = 1;
  });

  process.on("uncaughtException", (err) => {
    reportError(`${label} uncaught exception:`, err);
    process.exit(1);
  });
}

module.exports = { guarded, command, installProcessGuards, GUARDED_EXIT };