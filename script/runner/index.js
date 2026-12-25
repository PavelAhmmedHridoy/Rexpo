#!/usr/bin/env node
/**
 * script/runner/index.js — the runner entry point (Stage 5, Server Run).
 *
 * The runner is the "start the dev/start servers" stage of the script
 * pipeline, so it is also controlled by script/src/index.js. The logic now
 * lives in focused files and this entry only re-exports them:
 *
 *   runner/target.js        resolveTarget, scopedConfig — mode -> target
 *   runner/run-all.js       runAll — deps -> connectors -> server -> watchers
 *   runner/dev.js           runDev — Vite inside template/react
 *   runner/start.js         runStart — Metro inside template/expo
 *   runner/run-template-script.js  the shared `<pm> <script>` spawner
 *
 *   node script/runner/index.js dev     => start the react dev server
 *   node script/runner/index.js start   => start the expo server
 *   node script/runner/index.js start -c => shorthand for the same
 *
 * Legacy subcommands (deps, convert, sync, ...) are forwarded to the Stage 1
 * dispatcher in script/src/dispatch.js — the routing table exists there once
 * and this file no longer carries a second copy of it.
 */

const { runDev } = require("./dev");
const { runStart } = require("./start");
const { startWatchers } = require("../watcher");
const { runAll } = require("./run-all");
const { resolveTarget, scopedConfig } = require("./target");
const { syncDependencies } = require("../deps");
const { loadConfig } = require("../support/config");
const { reportError } = require("../support/log");

/**
 * Forward legacy script runner subcommands to the Stage 1 dispatcher.
 * These are the `node script/runner/index.js <subcommand>` forms that users
 * (and the `node script/index.js` alias) still call.
 */
function forwardLegacySubcommands(argv = process.argv.slice(2)) {
  const { runScriptSubcommand } = require("../src/dispatch.js");
  return runScriptSubcommand(argv);
}

module.exports = {
  runDev,
  runStart,
  startWatchers,
  runAll,
  resolveTarget,
  scopedConfig,
  syncDependencies,
  forwardLegacySubcommands,
};

// Allow `node script/runner/index.js` to run the legacy runner entry directly.
if (require.main === module) {
  try {
    // The runner entry normally starts servers. `start -c` is a shorthand
    // the user typed, and the `--` form belongs to the subcommands below.
    const argv = process.argv.slice(2);
    const isLegacyDevStart =
      (argv[0] === "dev" || argv[0] === "start" || argv[0] === "all") &&
      !argv.includes("--");

    if (isLegacyDevStart) {
      // `node script/runner/index.js dev|start|all` => start the matching
      // server through the full pipeline.
      const target = resolveTarget(argv);
      process.exitCode = runAll({ target }) === 0 ? 0 : 1;
    } else {
      process.exitCode = forwardLegacySubcommands(argv);
    }
  } catch (err) {
    reportError("[script/runner/index] unexpected error:", err);
    process.exitCode = 1;
  }
}
