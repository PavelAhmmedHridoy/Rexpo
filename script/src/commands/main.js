/**
 * src/commands/main.js — the full pipeline (`dev` / `start` / bare entry).
 *
 * Runs the two heavyweight stages in the only order that is correct:
 *
 *   1. runInstall()   — `<pm> install` inside each enabled template
 *   2. runAll()       — deps reconciliation -> connectors -> dev server(s)
 *                       -> watchers (see runner/run-all.js)
 *
 * The install must come first: the config connector regenerates each
 * template's package.json from the root bundles, so installing before the
 * bundles are reconciled would use stale manifests.
 *
 * This is the one path that may start servers — `sync`, `deps`, `convert`
 * and friends never reach it (see src/dispatch.js).
 */

const { runInstall } = require("../../install");
const { runAll, resolveTarget } = require("../../runner");

/**
 * Run the full script pipeline.
 *
 * @returns {number} 0 when the pipeline finished, 1 when the install step
 *   reported errors
 */
function main() {
  const installOk = runInstall();

  console.log(installOk ? "done" : "done (with install errors)");

  const failures = runAll({ target: resolveTarget() });
  console.log("runner done");

  return installOk && failures === 0 ? 0 : 1;
}

module.exports = { main };