/**
 * commands/maintenance.js — `rexpo deps` and `rexpo sync`.
 *
 * `deps` reconciles the root bundles from what src/ imports. `sync` regenerates
 * the templates from those bundles without starting a server — and, with
 * `--from-template`, runs the same routes backwards and copies a template's
 * files back into the root.
 *
 * The command bodies live once in script/src/commands/ (Stage 1) so the
 * `rexpo` CLI, `node script/src/index.js <sub>` and the legacy runner
 * forwarders cannot drift apart. This file only supplies the CLI's
 * REXPO_ROOT-aware project root.
 */

const { cmdDeps: runDeps } = require("../../src/commands/deps");
const { cmdSync: runSync } = require("../../src/commands/sync");
const { PACKAGE_ROOT } = require("../config");

/** `rexpo deps` — reconcile the dependency bundles only. */
function cmdDeps() {
  return runDeps([], { root: PACKAGE_ROOT });
}

/**
 * `rexpo sync [--next|--expo] [--from-template]` — see
 * script/src/commands/sync.js for the full behaviour.
 *
 * @param {string[]} argv - arguments after the `sync` command
 * @returns {number} exit code
 */
function cmdSync(argv = []) {
  return runSync(argv, { root: PACKAGE_ROOT });
}

module.exports = { cmdDeps, cmdSync };