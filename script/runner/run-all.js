/**
 * runner/run-all.js — Stage 5 (Server Run): the full pipeline for a target.
 *
 * Order matters:
 *   1. syncDependencies  reconcile each target's dependencies with what
 *                        src/ imports, so adding a library in an authoring
 *                        file is enough to get it installed
 *   2. syncConnectors    sync root files into the target template(s) via the
 *                        route-aware connectors (src/@app -> App.tsx /
 *                        app/index.tsx, src/@components -> components/*,
 *                        src/@pages -> pages/* or expo-router routes, ...)
 *   3. runDev / runStart start only the target's dev server (non-blocking):
 *                        `dev` -> react, `start` -> expo
 *   4. startWatchers     file watchers for live reload, scoped to the target
 *
 * Steps 1 and 2 must stay in that order: the dependency pass updates the
 * root package.json bundles, and the config connector regenerates each
 * template's package.json from them — running them the other way round
 * would erase every discovered dependency.
 *
 * Each step is isolated: a throw in one is logged with its stage name and
 * the pipeline continues, because a failed dependency pass should not stop
 * a sync the user is waiting on (and vice versa). The total failure count
 * is returned so callers can set a non-zero exit code.
 */

const { loadConfig } = require("../support/config");
const { scopedConfig } = require("./target");
const { guarded } = require("../support/errors");

/**
 * Run the full pipeline for a target template.
 *
 * @param {object} options - { target: "react" | "expo" | "all" }
 * @returns {number} count of pipeline stages that failed (0 = clean run)
 */
function runAll({ target = "all" } = {}) {
  const config = loadConfig();
  const scoped = scopedConfig(config, target);

  let failures = 0;

  failures += guarded("[runner/deps]", () => syncDependenciesStage(scoped), 1);

  failures += guarded("[runner/connect]", () => syncConnectorsStage(scoped), 1);

  // Start only the target's dev server (non-blocking)
  if (scoped.deploy?.react) {
    failures += guarded("[runner/dev]", () => (runDev() ? 0 : 1), 1);
  }
  if (scoped.deploy?.expo) {
    failures += guarded("[runner/start]", () => (runStart() ? 0 : 1), 1);
  }

  // Start file watchers for live reload
  failures += guarded("[runner/watch]", () => {
    const watchers = startWatchers(scoped);
    return watchers.length > 0 ? 0 : 1;
  }, 1);

  const label = target === "all" ? "all templates" : `template/${target}`;
  console.log(`[runner] Started ${label} servers and watchers.`);

  return failures;
}

// The three stages are required lazily so a broken optional dependency in one
// folder surfaces as a single guarded failure, not a load-time crash.
function syncDependenciesStage(scoped) {
  return require("../deps").syncDependencies(scoped);
}

function syncConnectorsStage(scoped) {
  const result = require("../connector").syncConnectors(scoped);
  return typeof result === "number" ? (result > 0 ? 1 : 0) : 0;
}

function runDev() {
  return require("./dev").runDev() !== false;
}

function runStart() {
  return require("./start").runStart() !== false;
}

function startWatchers(scoped) {
  return require("../watcher").startWatchers(scoped);
}

module.exports = { runAll };