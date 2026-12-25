#!/usr/bin/env node
/**
 * script/src/index.js — Stage 1 (Command Entry) for the script pipeline.
 *
 * Root package.json "main" points here, so every form of the command arrives
 * at this file:
 *
 *   - `node script/src/index.js`      the full pipeline (install + dev/start)
 *   - `node script/src/index.js dev`  only the react (web) dev server
 *   - `node script/src/index.js start` only the expo (mobile) server
 *   - `node script/src/index.js deps` dependency reconciliation only
 *   - `node script/src/index.js convert`, `convert:once`
 *   - `node script/src/index.js sync`, `sync:web`, `sync:app`, `sync:react`,
 *     `sync:expo`
 *   - `node script/src/index.js expo:update` — in-process delegation to
 *     script/expo-update/ (the `npx expo install --check` style probe)
 *
 * This file itself only decides WHICH entry runs and sets the process exit
 * code — routing lives in src/dispatch.js, each command body in
 * src/commands/. Server modes (bare / dev / start / all, and a leading flag)
 * are the only ones allowed to reach main(); maintenance subcommands never
 * do, because that used to run `<pm> install` and bind dev servers on all
 * interfaces when the user asked for a plain file sync.
 */

const { main } = require("./commands/main");
const { runScriptSubcommand } = require("./dispatch");
const { installProcessGuards } = require("../support/errors");
const { reportError } = require("../support/log");

/** Commands that run the full install + server pipeline. */
const SERVER_MODES = new Set(["dev", "start", "all"]);

/**
 * Decide which entry an argv belongs to.
 *
 * A bare invocation, a leading flag, or a server mode runs main(); every
 * other token is a maintenance subcommand and goes to the dispatcher.
 *
 * @param {string[]} argv
 * @returns {boolean}
 */
function isServerMode(argv) {
  const [command] = argv;
  return !command || command.startsWith("-") || SERVER_MODES.has(command);
}

// Auto-run the package main when this file is executed directly. Require
// this file as a module to obtain { main, cmdDeps, cmdSync, ... } with no
// side effects (tests, tooling, and the lower-level `node script/<name>.js`
// wrappers all do this).
if (require.main === module) {
  installProcessGuards("[script/src/index]");

  try {
    const argv = process.argv.slice(2);

    if (isServerMode(argv)) {
      process.exitCode = main(argv);
    } else {
      process.exitCode = runScriptSubcommand(argv);
    }
  } catch (err) {
    reportError("[script/src/index] unexpected error:", err);
    process.exitCode = 1;
  }
}

module.exports = {
  main,
  // Exported for script/runner/index.js's legacy forwarders, which require
  // these by name — exporting only `main` made every legacy subcommand throw
  // "cmdDeps is not a function" at runtime.
  cmdDeps: require("./commands/deps").cmdDeps,
  cmdSync: require("./commands/sync").cmdSync,
  cmdExpoUpdate: require("./commands/expo-update").cmdExpoUpdate,
  runScriptSubcommand,
};