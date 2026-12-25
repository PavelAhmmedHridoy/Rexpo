/**
 * src/dispatch.js — Stage 1 routing: subcommand name -> command module.
 *
 * `node script/src/index.js <subcommand>` lands here. Each case delegates to
 * a file under src/commands/ — the routing table is the only thing this
 * stage owns, so adding a command means one require and one case, never a
 * new inline body.
 *
 * Server modes (`dev` / `start` / `all`) and the CLI-owned commands
 * (`doctor` / `help`) are forwarded to cli/index.js, which owns their flag
 * text and target scoping. Maintenance commands (deps, convert, sync,
 * expo:update) run here and must never reach the server pipeline — routing
 * them through main() used to trigger `<pm> install` plus Vite/Metro on a
 * plain `sync`.
 */

const { cmdDeps } = require("./commands/deps");
const { cmdSync } = require("./commands/sync");
const { cmdConvert } = require("./commands/convert");
const { cmdExpoUpdate } = require("./commands/expo-update");

/** Every command this entry knows, for the help line on an unknown name. */
const COMMANDS = [
  "dev",
  "start",
  "all",
  "deps",
  "convert",
  "convert:once",
  "sync",
  "sync:web",
  "sync:app",
  "sync:react",
  "sync:expo",
  "expo:update",
  "doctor",
  "help",
];

/**
 * Run the script subcommands: convert, convert:once, sync, sync:web,
 * sync:app, sync:react, sync:expo, deps, expo:update, plus the CLI-owned
 * dev/start/all/doctor/help forwardings. Mirrors the root package.json
 * scripts.
 *
 * @param {string[]} argv - arguments after the entry point
 * @returns {number} exit code
 */
function runScriptSubcommand(argv = []) {
  const [cmd, ...args] = argv;

  switch (cmd) {
    case "deps":
      return cmdDeps(args);

    case "convert":
      return cmdConvert(args);

    case "convert:once":
      return runScriptSubcommand(["convert", "--once", ...args]);

    case "sync":
      return cmdSync(args);

    case "sync:web":
      return cmdSync(["--web", ...args]);

    case "sync:app":
      return cmdSync(["--expo", ...args]);

    case "sync:react":
      return cmdSync(["--web", "--from-template", ...args]);

    case "sync:expo":
      return cmdSync(["--expo", "--from-template", ...args]);

    case "expo:update":
      return cmdExpoUpdate(args);

    case "dev":
    case "start":
    case "all":
    case "doctor":
    case "help": {
      // These land in script/cli/index.js, not here — keep the script
      // entry a pure router and let the CLI own their dispatch.
      const { main: cliMain } = require("../cli/index.js");
      return cliMain([cmd, ...args]);
    }

    default:
      console.error(`[script/src/index] unknown command: ${cmd}`);
      console.log(`available subcommands: ${COMMANDS.join(", ")}`);
      return 1;
  }
}

module.exports = { runScriptSubcommand, COMMANDS };