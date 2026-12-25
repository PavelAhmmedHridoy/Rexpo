/**
 * src/commands/sync.js — `rexpo sync`: regenerate templates, no servers.
 *
 * Forward (default): run the route connectors so each enabled template is
 * regenerated from the root, converted on the way. Inverse
 * (`--from-template` / `--pull`): copy a template's files back into the root
 * verbatim, so a mangled root file can be recovered from the last generated
 * copy.
 *
 * Target flags (`--web`/`--react`, `--expo`/`--native`) scope either
 * direction to one template; with none, every enabled template is used.
 *
 * Shared by the script entry (src/dispatch.js) and the `rexpo` CLI
 * (cli/commands/maintenance.js).
 */

const { parse } = require("../../cli/args");
const { loadConfig, scopeDeploy } = require("../../cli/config");
const { targetsFromFlags } = require("../../deps");
const { syncConnectors } = require("../../connector");
const { pullTemplates } = require("../../connector/pull");
const { command } = require("../../support/errors");

/**
 * @param {string[]} [argv] - arguments after the `sync` command
 * @param {object} [options]
 * @param {string} [options.root] - project root to sync (defaults to the
 *   current directory; the CLI passes its REXPO_ROOT-aware PACKAGE_ROOT)
 * @returns {number} exit code
 */
function cmdSync(argv = [], { root = process.cwd() } = {}) {
  return command("[script/sync]", () => {
    const { flags } = parse(argv);
    const targets = targetsFromFlags(flags);
    const config = loadConfig();

    if (flags.has("from-template") || flags.has("pull")) {
      const templates = targets.length
        ? targets
        : ["react", "expo"].filter((t) => config.deploy?.[t]);

      if (templates.length === 0) {
        console.log("[rexpo] No target enabled, nothing to pull.");
        return 0;
      }

      pullTemplates(templates, root);
      return 0;
    }

    syncConnectors({ ...config, deploy: scopeDeploy(config, targets) });
    return 0;
  });
}

module.exports = { cmdSync };