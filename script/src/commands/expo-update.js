/**
 * src/commands/expo-update.js — `expo:update`.
 *
 * Like `npx expo install --check` and, with `--fix`, `npx expo install
 * --fix`: it verifies the installed Expo SDK packages in template/expo
 * match the declared ranges, and prints actionable commands when something
 * is stale. The probe/fix implementation lives in script/expo-update/.
 *
 * Only the wrapper's own flags (`--skip-check`, `--no-check`) are stripped
 * before forwarding. The expo modes `--fix` and `--check` are NOT filtered
 * here — they have to reach script/expo-update/index.js, which consumes them
 * (and the rest of argv) before anything is handed to the expo CLI, so the
 * expo CLI never sees an unknown option either way. The module is required
 * in-process — never spawned with a cwd-relative path or a Windows shell,
 * which is what this wrapper used to do with raw user argv.
 */

const { command } = require("../../support/errors");

/** Flags the wrapper consumes itself and never forwards to expo. */
const WRAPPER_FLAGS = new Set(["--skip-check", "--no-check"]);

/**
 * Keep every flag the wrapper does not own, so `--fix` / `--check` (and any
 * other valid expo flag) survive the trip down to the runner.
 *
 * @param {string[]} [argv] - raw argv after the subcommand name
 * @returns {string[]} argv minus the wrapper-only flags
 */
function forwardArgs(argv = []) {
  return argv.filter((arg) => !WRAPPER_FLAGS.has(arg));
}

/**
 * @param {string[]} [argv] - extra flags forwarded to the expo CLI
 * @returns {number} 0 when packages match (or are fixed), 1 when stale,
 *   2 on error
 */
function cmdExpoUpdate(argv = []) {
  return command(
    "[expo:update]",
    () => {
      const { main: runExpoUpdate } = require("../../expo-update/index.js");
      return runExpoUpdate(forwardArgs(argv));
    },
    2
  );
}

module.exports = { cmdExpoUpdate, forwardArgs, WRAPPER_FLAGS };
