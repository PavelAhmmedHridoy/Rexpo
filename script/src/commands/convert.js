/**
 * src/commands/convert.js — `convert` / `convert:once`.
 *
 * One conversion pass over every enabled template, then either stop
 * (`--once` / `--no-watch`) or arm the live watcher so edits keep syncing.
 *
 * This switch case used to exist twice, byte-for-byte, in src/index.js and
 * runner/index.js's legacy forwarders — a fix applied to one copy silently
 * missed the other. It lives here once and both entries call it.
 */

const { loadConfig } = require("../../cli/config");
const { command } = require("../../support/errors");

/**
 * Run the convert command.
 *
 * @param {string[]} [args] - arguments after the `convert` command
 * @returns {number} 0 on a completed pass or an armed watcher, 1 when
 *   `syncConnectors` failed or the watcher could not start
 */
function cmdConvert(args = []) {
  return command("[converter]", () => {
    const once = args.includes("--once") || args.includes("--no-watch");
    const { syncConnectors } = require("../../connector");
    const { startWatchers } = require("../../watcher");
    const config = loadConfig();

    console.log("[converter] converting src/ -> enabled templates...");
    const failed = syncConnectors(config);
    console.log("[converter] pass complete.");

    if (failed > 0) {
      console.error(
        `[converter] ${failed} connector(s) failed — see errors above.`
      );
      return 1;
    }

    if (once) return 0;

    const watchers = startWatchers(config);
    if (watchers.length === 0) {
      console.error(
        "[converter] live watch did not start — see the preflight errors above."
      );
      return 1;
    }

    process.on("SIGINT", () => {
      console.log("\n[converter] stopping live watch...");
      watchers.forEach((watcher) => watcher.close());
      process.exit(0);
    });

    return 0;
  });
}

module.exports = { cmdConvert };