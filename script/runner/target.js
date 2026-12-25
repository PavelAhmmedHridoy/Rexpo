/**
 * runner/target.js — which template a CLI mode runs against.
 *
 * Pure functions over the mode string and the config — no filesystem, no
 * process, so both the runner entry and any test can call them directly.
 */

/**
 * Map a CLI mode to a template target:
 *   dev   -> react (web)
 *   start -> expo (mobile)
 *   (nothing / anything else) -> all
 *
 * @param {string[]} [argv]
 * @returns {"react"|"expo"|"all"}
 */
function resolveTarget(argv = process.argv.slice(2)) {
  const args = argv.map((a) => a.replace(/^--/, "").toLowerCase());
  if (args.includes("dev")) return "react";
  if (args.includes("start")) return "expo";
  return "all";
}

/**
 * Deploy-scoped copy of config for a target, so connectors, servers and
 * watchers only touch the requested template(s). Still respects the deploy
 * flags from rexpo.config.js (e.g. `dev` won't start react if
 * deploy.react is false).
 *
 * @param {object} config - rexpo.config.js
 * @param {"react"|"expo"|"all"} target
 * @returns {object}
 */
function scopedConfig(config, target) {
  const wantReact = target === "react" || target === "all";
  const wantExpo = target === "expo" || target === "all";

  return {
    ...config,
    deploy: {
      react: wantReact && !!config.deploy?.react,
      expo: wantExpo && !!config.deploy?.expo,
    },
  };
}

module.exports = { resolveTarget, scopedConfig };