/**
 * src/commands/deps.js — `rexpo deps`: reconcile the dependency bundles.
 *
 * Reads what `src/` imports, resolves a version for every package missing
 * from the root `react` / `expo` bundle entries, and persists the bundles
 * (deps/index.js). It never starts a server and never runs a package
 * manager — install is a separate, explicit step.
 *
 * Shared by the script entry (src/dispatch.js), the `rexpo` CLI
 * (cli/commands/maintenance.js) and the legacy runner forwarders, so the
 * counts and the failure shape are identical on every path.
 */

const { syncDependencies } = require("../../deps");
const { parse } = require("../../cli/args");
const { loadConfig } = require("../../cli/config");
const { command } = require("../../support/errors");

/**
 * @param {string[]} [argv] - arguments after the `deps` command
 * @param {object} [options]
 * @param {string} [options.root] - project root to reconcile (defaults to
 *   the current directory; the CLI passes its REXPO_ROOT-aware PACKAGE_ROOT)
 * @returns {number} exit code
 */
function cmdDeps(argv = [], { root = process.cwd() } = {}) {
  return command("[script/deps]", () => {
    parse(argv); // validate argv shape; deps reads no flags today
    const config = loadConfig();
    const result = syncDependencies(config, root);

    const addedCount = Object.values(result.added).reduce(
      (total, list) => total + list.length,
      0
    );
    const unresolvedCount = Object.values(result.unresolved).reduce(
      (total, list) => total + list.length,
      0
    );

    console.log(
      `[rexpo] ${addedCount} added, ${unresolvedCount} unresolved, ${
        addedCount === 0 ? "already in sync" : "bundles written"
      }.`
    );
    return 0;
  });
}

module.exports = { cmdDeps };