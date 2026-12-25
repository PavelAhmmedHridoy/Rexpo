#!/usr/bin/env node
/**
 * expo-update/index.js — `rexpo expo:update`: like `npx expo install --check`.
 *
 * It verifies the Expo SDK packages actually installed in template/expo match
 * the declared ranges in that template's package.json, and prints actionable
 * commands when something is out of date. Like `npx expo install --check`, it
 * probes the native target without starting a server. Pass `--fix` to also run
 * `expo install --fix` when the probe reports stale packages.
 *
 * Flags this module owns (consumed here, never handed to the expo CLI):
 *
 *   --fix     probe, then run `<pm> expo install --fix` inside template/expo
 *   --check   probe only — the default mode, accepted for symmetry with the
 *             expo CLI and so it is not forwarded twice
 *
 * Every other token in argv is forwarded verbatim to `expo install --check`,
 * which is why the wrapper in src/commands/expo-update.js only strips its own
 * flags before requiring this file.
 *
 * The package manager is detected from the lockfile next to the template
 * (then the project root lockfile, then `npm_config_user_agent`): `expo
 * install --fix` writes a lockfile, so running it through a manager that does
 * not own template/expo is how a template ends up with two of them.
 *
 * Exit: 0 when all packages match (or the fix succeeded), 1 when packages are
 * stale and `--fix` was not passed, 2 on error (the probe could not run, or
 * the fix failed). Never throws: every step catches its own failure and maps
 * it to an exit code; `command()` in the wrapper is the last line of defence.
 */

const { execFileSync } = require("child_process");
const { existsSync } = require("fs");
const { join, relative } = require("path");
const { detectPackageManager } = require("../support/package-manager");

/** Where the native template lives (overridable in tests). */
const EXPO_TEMPLATE_DIR = join(process.cwd(), "template", "expo");

/** `expo install --fix` may run a whole install — give the network time. */
const FIX_TIMEOUT_MS = 120000;

/** Flags this module consumes before anything reaches the expo CLI. */
const MODE_FLAGS = new Set(["--fix", "--check"]);

/** Lockfile -> the manager that owns that folder, in detection order. */
const LOCKFILES = [
  ["pnpm-lock.yaml", "pnpm"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
  ["yarn.lock", "yarn"],
  ["package-lock.json", "npm"],
  ["npm-shrinkwrap.json", "npm"],
];

/**
 * How each package manager runs a binary from node_modules/.bin: pnpm and
 * yarn fall through to the local binary on their own, npm needs `exec --`,
 * bun needs bunx (plain `bun <name>` would be read as a script path).
 */
const EXPO_LAUNCHERS = {
  pnpm: { bin: "pnpm", args: ["expo"] },
  yarn: { bin: "yarn", args: ["expo"] },
  bun: { bin: "bunx", args: ["expo"] },
  npm: { bin: "npm", args: ["exec", "--", "expo"] },
};

/**
 * Split the caller's argv into the two mode flags this module owns and the
 * args that are forwarded to `expo install --check`.
 *
 * @param {string[]} [argv]
 * @returns {{fix: boolean, check: boolean, forwarded: string[]}}
 */
function splitArgs(argv = []) {
  const forwarded = [];
  let fix = false;
  let check = false;

  for (const arg of argv) {
    if (MODE_FLAGS.has(arg)) {
      if (arg === "--fix") fix = true;
      else check = true;
      continue;
    }
    forwarded.push(arg);
  }

  return { fix, check, forwarded };
}

/**
 * Look for a lockfile that says who owns `dir`.
 *
 * @param {string|null|undefined} dir
 * @returns {{pm: string, source: string}|null}
 */
function findLockfileManager(dir) {
  if (!dir) return null;
  for (const [lockfile, pm] of LOCKFILES) {
    if (existsSync(join(dir, lockfile))) return { pm, source: lockfile };
  }
  return null;
}

/**
 * Detect the package manager that should run inside template/expo.
 *
 * Order: the template's own lockfile (it owns the install), then the project
 * root lockfile, then the manager that launched this process, then npm.
 *
 * @param {object} [options]
 * @param {string} [options.templateDir]
 * @param {string} [options.rootDir]
 * @param {NodeJS.ProcessEnv} [options.env]
 * @returns {{pm: string, source: string}}
 */
function resolvePackageManager(options = {}) {
  const templateDir = options.templateDir || EXPO_TEMPLATE_DIR;
  const rootDir = options.rootDir === undefined ? process.cwd() : options.rootDir;
  const env = options.env || process.env;

  const owned =
    findLockfileManager(templateDir) || findLockfileManager(rootDir);
  if (owned) return owned;

  const launched = detectPackageManager(env);
  if (launched) return { pm: launched, source: "npm_config_user_agent" };

  return { pm: "npm", source: "default" };
}

/**
 * Build the argv that runs `expo <expoArgs...>` through `pm`.
 *
 * Unknown managers fall back to the npm launcher, which is the one form
 * guaranteed to exist next to node itself (`npm exec` ships with npm).
 *
 * @param {string} pm
 * @param {string[]} [expoArgs]
 * @returns {{bin: string, args: string[]}}
 */
function buildExpoCommand(pm, expoArgs = []) {
  const launcher = EXPO_LAUNCHERS[pm] || EXPO_LAUNCHERS.npm;
  return { bin: launcher.bin, args: [...launcher.args, ...expoArgs] };
}

/**
 * stdout + stderr of a failed child. `String(err.output)` used to be used
 * here, which joins the array with commas and prefixed every report with ",,".
 *
 * @param {Error & {stdout?: string, stderr?: string}} err
 * @returns {string}
 */
function collectOutput(err) {
  const parts = [err.stdout, err.stderr]
    .filter((value) => value != null && String(value).trim() !== "")
    .map((value) => String(value).trim());

  if (parts.length) return parts.join("\n");
  return err.message ? String(err.message).trim() : "";
}

/** True when the child never started (missing binary, no permission, ...). */
function isSpawnFailure(err) {
  return typeof (err && err.code) === "string" && err.code !== "ETIMEDOUT";
}

/** True when execFileSync gave up on its own timeout. */
function isTimeout(err) {
  return !!(err && err.code === "ETIMEDOUT");
}

/**
 * Nest every line but the first under the `[expo:update]` prefix.
 *
 * @param {string} text
 * @returns {string}
 */
function indent(text) {
  return String(text).replace(/\n/g, "\n   ");
}

/**
 * Short, readable form of a path for log lines (`template/expo` instead of
 * the absolute path when we are inside the project).
 *
 * @param {string} target
 * @returns {string}
 */
function displayPath(target) {
  const rel = relative(process.cwd(), target);
  return rel && !rel.startsWith("..") ? rel : target;
}

/**
 * Run `expo install --check` inside template/expo, forcing a non-interactive
 * run with `CI=true` so it exits on its own after printing the result (it
 * would otherwise open the interactive dev server).
 *
 * A non-zero exit means "packages are out of date" — that is the signal the
 * caller acts on, so it is reported as `{ ok: false, ran: true }`, never as a
 * failure to run the probe.
 *
 * @param {string[]} [extraArgs] - extra flags forwarded to `expo install`
 * @param {object} [options]
 * @param {string} [options.templateDir]
 * @param {string} [options.pm] - already-detected package manager
 * @param {function} [options.runner] - injectable execFileSync (tests)
 * @returns {{ok: boolean, ran: boolean, pm: string, output: string}}
 *   `ok` the probe found no stale package, `ran` the probe actually executed
 */
function runExpoCheck(extraArgs = [], options = {}) {
  const templateDir = options.templateDir || EXPO_TEMPLATE_DIR;
  const run = options.runner || execFileSync;
  const pm =
    options.pm ||
    resolvePackageManager({
      templateDir,
      rootDir: options.rootDir,
      env: options.env,
    }).pm;

  const { bin, args } = buildExpoCommand(pm, ["install", "--check", ...extraArgs]);

  try {
    const output = run(bin, args, {
      cwd: templateDir,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, CI: "true" },
    });

    return {
      ok: true,
      ran: true,
      pm,
      output: String(output == null ? "" : output).trim(),
    };
  } catch (err) {
    if (isTimeout(err)) {
      return {
        ok: false,
        ran: false,
        pm,
        output: "`expo install --check` timed out — check your network and retry.",
      };
    }
    if (isSpawnFailure(err)) {
      return {
        ok: false,
        ran: false,
        pm,
        output: `could not run \`${bin}\` (${err.message}) — is ${pm} installed and on your PATH?`,
      };
    }
    // A non-zero exit is the check doing its job: stale packages (or a
    // dependency error). Hand the captured output back for reporting.
    if (typeof err.status === "number" && err.status !== 0) {
      return {
        ok: false,
        ran: true,
        pm,
        output:
          collectOutput(err) ||
          `\`expo install --check\` exited with status ${err.status} and printed no output.`,
      };
    }
    return { ok: false, ran: false, pm, output: err.message || "expo install --check failed" };
  }
}

/**
 * Turn an `expo install --check` output line into a "this package is stale"
 * report. A stale line looks like:
 *
 *   expo@57.0.28 - expected version: ~57.0.30
 *
 * @param {string} line
 * @returns {{pkg: string, installed: string, expected: string, note: string}|null}
 */
function parseStaleLine(line) {
  const trimmed = line.trim();

  // Scoped names (`@expo/router@57.0.26`) contain `/` and a leading `@`.
  const match = trimmed.match(
    /^\s*([A-Za-z0-9@_\-.\/]+)@([0-9][^\s-]+)\s*-\s*expected version:\s*(.+)$/
  );
  if (!match) return null;

  const pkg = match[1];
  const installed = match[2];
  const expected = match[3].trim();

  return {
    pkg,
    installed,
    expected,
    note: `installed ${installed}, expected ${expected}`,
  };
}

/**
 * Turn an `expo install --check` output line into a human-readable report.
 *
 * @param {string} line
 * @returns {{pkg: string, note: string}|null}
 */
function parseErrorLine(line) {
  const trimmed = line.trim();

  // Catch lines like: "error Could not resolve dependency: npm i regenerator-runtime@0.14.1"
  const match = trimmed.match(
    /error\s+(?:Could not resolve dependency|Invalid or unexpected token)\s*?:?\s*(.*)/i
  );
  if (!match) return null;

  return { pkg: match[1].trim(), note: "declared range does not match installed packages" };
}

/**
 * Evaluate the output of `expo install --check`.
 *
 * @param {string} output
 * @param {object} [options]
 * @param {string} [options.pm] - package manager used in the printed command
 * @returns {{ok: boolean, stale: boolean, message: string}}
 *   `ok` nothing to do, `stale` the packages can be fixed, otherwise an error
 */
function analyse(output, options = {}) {
  const pm = options.pm || "pnpm";
  const text = String(output == null ? "" : output);
  const lines = text.split("\n");

  const stale = [];
  const errors = [];

  for (const line of lines) {
    const parsed = parseStaleLine(line);
    if (parsed) {
      stale.push(parsed);
      continue;
    }

    const err = parseErrorLine(line);
    if (err) errors.push(err);
  }

  // The check failed without telling us what is stale: report it verbatim
  // instead of pretending everything matched (which used to exit 1 with an
  // "all declared ranges match" message).
  if (stale.length === 0 && errors.length === 0) {
    const detail = text.trim();
    return {
      ok: false,
      stale: false,
      message:
        "expo install --check failed without reporting stale packages." +
        (detail ? `\n   ${indent(detail)}` : ""),
    };
  }

  // A real dependency error (non-zero exit, no stale list) is not something
  // a version bump fixes — surface the raw lines.
  if (stale.length === 0) {
    return {
      ok: false,
      stale: false,
      message:
        `expo install --check reported errors:` +
        errors.map((e) => `\n   ${e.note}`).join("") +
        errors.map((e) => `\n   ${e.pkg}`).join(""),
    };
  }

  const report = [`${stale.length} package(s) out of date:`];
  for (const s of stale) report.push(`   ${s.pkg}: ${s.note}`);

  report.push(
    "",
    "Fix:",
    `   ${pm} expo:update --fix`,
    `   or by hand: cd template/expo && ${pm} expo install --fix`
  );

  return { ok: false, stale: true, message: report.join("\n") };
}

/**
 * Explain why `expo install --fix` failed, in one line a user can act on.
 *
 * @param {Error} err
 * @param {string} bin - the package manager that was spawned
 * @returns {string}
 */
function fixFailureMessage(err, bin) {
  if (isTimeout(err)) {
    return (
      `\`expo install --fix\` timed out after ${FIX_TIMEOUT_MS / 1000}s — ` +
      "the install needs longer than that; retry when the network is faster."
    );
  }
  if (isSpawnFailure(err)) {
    return `could not run \`${bin}\` (${err.message}) — is ${bin} installed and on your PATH?`;
  }
  return (
    collectOutput(err) ||
    `\`expo install --fix\` failed with status ${err.status ?? "unknown"}.`
  );
}

/**
 * Run `expo install --fix` inside template/expo when packages are out of date.
 *
 * The command is built from the detected package manager, runs with the
 * template as its cwd, is forced non-interactive with `CI=true`, and is given
 * FIX_TIMEOUT_MS so a slow registry does not abort a legitimate install.
 *
 * @param {object} [options]
 * @param {string} [options.templateDir]
 * @param {string} [options.pm] - already-detected package manager
 * @param {string[]} [options.extraArgs] - extra flags for the expo CLI
 * @param {function} [options.runner] - injectable execFileSync (tests)
 * @returns {{ok: boolean, pm: string, command: string, message: string}}
 */
function applyFix(options = {}) {
  const templateDir = options.templateDir || EXPO_TEMPLATE_DIR;
  const run = options.runner || execFileSync;
  const pm =
    options.pm ||
    resolvePackageManager({
      templateDir,
      rootDir: options.rootDir,
      env: options.env,
    }).pm;

  const { bin, args } = buildExpoCommand(pm, [
    "install",
    "--fix",
    ...(options.extraArgs || []),
  ]);
  const command = `${bin} ${args.join(" ")}`;

  // The expo CLI lives in the template's node_modules: without it there is
  // nothing to run, and saying so beats a bare "command not found".
  if (!existsSync(join(templateDir, "node_modules"))) {
    return {
      ok: false,
      pm,
      command,
      message:
        `${displayPath(templateDir)} has no node_modules — ` +
        `run \`cd ${displayPath(templateDir)} && ${pm} install\` first.`,
    };
  }

  try {
    const output = run(bin, args, {
      cwd: templateDir,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: FIX_TIMEOUT_MS,
      env: { ...process.env, CI: "true" },
    });

    return {
      ok: true,
      pm,
      command,
      message: String(output == null ? "" : output).trim(),
    };
  } catch (err) {
    return { ok: false, pm, command, message: fixFailureMessage(err, bin) };
  }
}

/**
 * `rexpo expo:update`.
 *
 * @param {string[]} [extraArgs] - flags from the CLI; `--fix` also runs
 *   `expo install --fix`, `--check` is the probe itself, everything else is
 *   forwarded to `expo install --check`
 * @param {object} [options] - injectable paths/runner for tests
 * @returns {number} 0 when all packages match (or were fixed), 1 when stale,
 *   2 on error
 */
function main(extraArgs = [], options = {}) {
  const templateDir = options.templateDir || EXPO_TEMPLATE_DIR;
  const { fix, check, forwarded } = splitArgs(extraArgs);

  const { pm, source } = resolvePackageManager({
    templateDir,
    rootDir: options.rootDir,
    env: options.env,
  });

  console.log(
    `[expo:update] checking ${displayPath(templateDir)} against the declared Expo SDK ranges ...`
  );
  console.log(`[expo:update] package manager: ${pm} (${source})`);

  const probe = runExpoCheck(forwarded, { ...options, templateDir, pm });

  // The probe could not run at all (missing package manager, timeout): no
  // amount of --fix helps, so report it and stop.
  if (!probe.ran) {
    console.error(`[expo:update] ${probe.output}`);
    return 2;
  }

  if (probe.ok) {
    console.log(`[expo:update] all declared Expo SDK ranges match the installed packages.`);
    if (probe.output) console.log(`[expo:update] ${indent(probe.output)}`);
    if (check && fix) console.log(`[expo:update] --check and --fix both given: nothing to fix.`);
    return 0;
  }

  const report = analyse(probe.output, { pm });

  // No --fix: report the stale packages (1) or the failure (2) and stop.
  if (!fix) {
    console.error(`[expo:update] ${report.message}`);
    return report.stale ? 1 : 2;
  }

  // --fix: show what is wrong, then actually run the install step.
  console.log(`[expo:update] ${report.message}`);
  if (check) console.log(`[expo:update] --check and --fix both given: running the fix.`);

  const planned = buildExpoCommand(pm, ["install", "--fix", ...forwarded]);
  console.log(
    `[expo:update] running \`${planned.bin} ${planned.args.join(" ")}\` in ${displayPath(templateDir)} ` +
      `(timeout ${FIX_TIMEOUT_MS / 1000}s) ...`
  );

  const applied = applyFix({ ...options, templateDir, pm, extraArgs: forwarded });

  if (applied.ok) {
    if (applied.message) console.log(`[expo:update] ${indent(applied.message)}`);
    console.log(
      `[expo:update] fix applied — \`${applied.command}\` finished in ${displayPath(templateDir)}.`
    );
    return 0;
  }

  console.error(`[expo:update] fix failed: ${applied.message}`);
  return 2;
}

if (require.main === module) {
  // Expecting `npx rexpo-script expo:update` or a `rexpo expo:update` alias.
  // Extra args (e.g. `--fix`) are passed through to the expo CLI.
  process.exitCode = main(process.argv.slice(2));
}

module.exports = {
  main,
  runExpoCheck,
  analyse,
  applyFix,
  parseStaleLine,
  parseErrorLine,
  splitArgs,
  resolvePackageManager,
  buildExpoCommand,
  collectOutput,
  FIX_TIMEOUT_MS,
  EXPO_TEMPLATE_DIR,
  LOCKFILES,
  EXPO_LAUNCHERS,
};
