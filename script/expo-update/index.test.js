/**
 * index.test.js — the `expo:update` contract.
 *
 * Three things are pinned here, because each of them silently broke the
 * command once already:
 *
 *   1. `--fix` reaches the runner and is turned into `expo install --fix`
 *      (and `--check` is not forwarded twice to the check itself).
 *   2. The fix runs through the detected package manager, inside the
 *      template, with the 120s network timeout.
 *   3. Exit codes: 0 match/fixed, 1 stale without `--fix`, 2 error.
 *
 * Every spawn goes through an injected runner (a fake execFileSync), so the
 * suite never touches the network or template/expo's node_modules.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const {
  main,
  runExpoCheck,
  analyse,
  applyFix,
  parseStaleLine,
  splitArgs,
  resolvePackageManager,
  buildExpoCommand,
  collectOutput,
  FIX_TIMEOUT_MS,
} = require("./index");

/** Verbatim `expo install --check` output when packages are stale. */
const STALE_OUTPUT = [
  "The following packages should be updated for best compatibility with the installed expo version:",
  "  expo@57.0.28 - expected version: ~57.0.31",
  "  @expo/router@57.0.26 - expected version: ~57.0.29",
  "Your project may not work correctly until you install the expected versions of the packages.",
  "Found outdated dependencies",
  "",
].join("\n");

/** An error shaped like the one execFileSync throws on a non-zero exit. */
function exitError({ status = 1, stdout = "", stderr = "" } = {}) {
  const err = new Error(`Command failed with status ${status}`);
  err.status = status;
  err.stdout = stdout;
  err.stderr = stderr;
  return err;
}

/** An error shaped like a binary that is not on PATH. */
function spawnError(code = "ENOENT") {
  const err = new Error(`spawnSync pnpm ${code}`);
  err.code = code;
  err.status = null;
  return err;
}

/** A temp folder that looks like a template we can run expo inside. */
function makeTemplate(t, { lockfile = "pnpm-lock.yaml", nodeModules = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rexpo-expo-update-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  if (lockfile) fs.writeFileSync(path.join(dir, lockfile), "");
  if (nodeModules) fs.mkdirSync(path.join(dir, "node_modules"));
  return dir;
}

/** An execFileSync stand-in that records every call. */
function recorder(behaviour) {
  const calls = [];
  const runner = (bin, args, opts) => {
    calls.push({ bin, args, opts });
    return typeof behaviour === "function" ? behaviour(calls.length) : behaviour;
  };
  return { calls, runner };
}

/** Run `fn` with console captured, returning its exit code and log lines. */
function capture(fn) {
  const lines = [];
  const originalLog = console.log;
  const originalError = console.error;
  console.log = (...args) => lines.push(args.join(" "));
  console.error = (...args) => lines.push(args.join(" "));
  try {
    return { code: fn(), lines };
  } finally {
    console.log = originalLog;
    console.error = originalError;
  }
}

/* ------------------------------------------------------------------ flags */

test("splitArgs consumes the expo modes and forwards everything else", () => {
  assert.deepEqual(splitArgs(["--fix"]), { fix: true, check: false, forwarded: [] });
  assert.deepEqual(splitArgs(["--check"]), { fix: false, check: true, forwarded: [] });
  assert.deepEqual(splitArgs(["--check", "--verbose"]), {
    fix: false,
    check: true,
    forwarded: ["--verbose"],
  });
  assert.deepEqual(splitArgs(["--verbose", "--fix", "--json"]), {
    fix: true,
    check: false,
    forwarded: ["--verbose", "--json"],
  });
  assert.deepEqual(splitArgs([]), { fix: false, check: false, forwarded: [] });
});

/* --------------------------------------------------------- package manager */

test("the template's own lockfile decides the package manager", (t) => {
  const dir = makeTemplate(t, { lockfile: "bun.lock" });
  const root = makeTemplate(t, { lockfile: "pnpm-lock.yaml", nodeModules: false });

  assert.deepEqual(resolvePackageManager({ templateDir: dir, rootDir: root, env: {} }), {
    pm: "bun",
    source: "bun.lock",
  });
});

test("the root lockfile is the fallback when the template has none", (t) => {
  const empty = makeTemplate(t, { lockfile: null, nodeModules: false });
  const root = makeTemplate(t, { lockfile: "pnpm-lock.yaml", nodeModules: false });

  assert.deepEqual(resolvePackageManager({ templateDir: empty, rootDir: root, env: {} }), {
    pm: "pnpm",
    source: "pnpm-lock.yaml",
  });
});

test("without any lockfile the launching package manager wins", (t) => {
  const empty = makeTemplate(t, { lockfile: null, nodeModules: false });

  assert.deepEqual(
    resolvePackageManager({
      templateDir: empty,
      rootDir: empty,
      env: { npm_config_user_agent: "bun/1.2.0 npm/? node/v26" },
    }),
    { pm: "bun", source: "npm_config_user_agent" }
  );
});

test("with no signal at all we fall back to npm", (t) => {
  const empty = makeTemplate(t, { lockfile: null, nodeModules: false });

  assert.deepEqual(resolvePackageManager({ templateDir: empty, rootDir: empty, env: {} }), {
    pm: "npm",
    source: "default",
  });
});

test("each package manager gets a launcher that can run a local binary", () => {
  assert.deepEqual(buildExpoCommand("pnpm", ["install", "--fix"]), {
    bin: "pnpm",
    args: ["expo", "install", "--fix"],
  });
  assert.deepEqual(buildExpoCommand("yarn", ["install", "--fix"]), {
    bin: "yarn",
    args: ["expo", "install", "--fix"],
  });
  assert.deepEqual(buildExpoCommand("bun", ["install", "--fix"]), {
    bin: "bunx",
    args: ["expo", "install", "--fix"],
  });
  assert.deepEqual(buildExpoCommand("npm", ["install", "--check"]), {
    bin: "npm",
    args: ["exec", "--", "expo", "install", "--check"],
  });
  // An unknown manager must still resolve to something that exists with node.
  assert.deepEqual(buildExpoCommand("cnpm", ["install", "--fix"]).bin, "npm");
});

/* ------------------------------------------------------------------ parse */

test("parseStaleLine reads plain and scoped package names", () => {
  assert.deepEqual(parseStaleLine("  expo@57.0.28 - expected version: ~57.0.31"), {
    pkg: "expo",
    installed: "57.0.28",
    expected: "~57.0.31",
    note: "installed 57.0.28, expected ~57.0.31",
  });
  assert.equal(
    parseStaleLine("  @expo/router@57.0.26 - expected version: ~57.0.29").pkg,
    "@expo/router"
  );
  assert.equal(parseStaleLine("Found outdated dependencies"), null);
});

test("collectOutput joins stdout and stderr without String(err.output) commas", () => {
  assert.equal(collectOutput({ stdout: "", stderr: "stale line\n", message: "boom" }), "stale line");
  assert.equal(collectOutput({ stdout: "a\n", stderr: "b\n", message: "boom" }), "a\nb");
  assert.equal(collectOutput({ message: "nothing captured" }), "nothing captured");
});

/* ---------------------------------------------------------------- analyse */

test("analyse reports stale packages with an actionable fix command", () => {
  const report = analyse(STALE_OUTPUT, { pm: "pnpm" });

  assert.equal(report.ok, false);
  assert.equal(report.stale, true);
  assert.match(report.message, /2 package\(s\) out of date/);
  assert.match(report.message, /expo: installed 57\.0\.28, expected ~57\.0\.31/);
  assert.match(report.message, /@expo\/router/);
  assert.match(report.message, /pnpm expo:update --fix/);
});

test("analyse reports dependency errors as errors, not as staleness", () => {
  const report = analyse("error Could not resolve dependency: npm i regenerator-runtime@0.14.1", {
    pm: "pnpm",
  });

  assert.equal(report.ok, false);
  assert.equal(report.stale, false);
  assert.match(report.message, /reported errors/);
});

test("an empty failure is an error, never an 'everything matches' line", () => {
  const report = analyse("", { pm: "pnpm" });

  assert.equal(report.ok, false);
  assert.equal(report.stale, false);
  assert.match(report.message, /without reporting stale packages/);
});

/* ------------------------------------------------------------- runExpoCheck */

test("the probe runs `<pm> expo install --check` non-interactively in the template", (t) => {
  const dir = makeTemplate(t);
  const { calls, runner } = recorder("Checked 30 packages");

  const result = runExpoCheck(["--verbose"], { templateDir: dir, pm: "pnpm", runner });

  assert.equal(result.ok, true);
  assert.equal(result.ran, true);
  assert.equal(result.output, "Checked 30 packages");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].bin, "pnpm");
  assert.deepEqual(calls[0].args, ["expo", "install", "--check", "--verbose"]);
  assert.equal(calls[0].opts.cwd, dir);
  assert.equal(calls[0].opts.env.CI, "true");
});

test("a non-zero probe exit means 'stale', with the captured output", (t) => {
  const dir = makeTemplate(t);
  const { runner } = recorder(() => {
    throw exitError({ status: 1, stderr: STALE_OUTPUT });
  });

  const result = runExpoCheck([], { templateDir: dir, pm: "pnpm", runner });

  assert.equal(result.ok, false);
  assert.equal(result.ran, true);
  assert.equal(result.output, STALE_OUTPUT.trim());
  assert.ok(!result.output.includes(",,"), "no comma artifact from String(err.output)");
});

test("a probe that never started is reported as not-run", (t) => {
  const dir = makeTemplate(t);
  const { runner } = recorder(() => {
    throw spawnError("ENOENT");
  });

  const result = runExpoCheck([], { templateDir: dir, pm: "pnpm", runner });

  assert.equal(result.ok, false);
  assert.equal(result.ran, false);
  assert.match(result.output, /could not run `pnpm`/);
});

/* ---------------------------------------------------------------- applyFix */

test("the fix runs `<pm> expo install --fix` in the template with a 120s timeout", (t) => {
  const dir = makeTemplate(t);
  const { calls, runner } = recorder("added 4 packages");

  const result = applyFix({ templateDir: dir, pm: "pnpm", runner });

  assert.equal(result.ok, true);
  assert.equal(result.message, "added 4 packages");
  assert.equal(FIX_TIMEOUT_MS, 120000);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].args, ["expo", "install", "--fix"]);
  assert.equal(calls[0].opts.cwd, dir);
  assert.equal(calls[0].opts.timeout, 120000);
  assert.equal(calls[0].opts.env.CI, "true");
});

test("npm runs the fix through `npm exec --`", (t) => {
  const dir = makeTemplate(t);
  const { calls, runner } = recorder("");

  applyFix({ templateDir: dir, pm: "npm", runner });

  assert.equal(calls[0].bin, "npm");
  assert.deepEqual(calls[0].args, ["exec", "--", "expo", "install", "--fix"]);
});

test("a failed install surfaces expo's output and reports failure", (t) => {
  const dir = makeTemplate(t);
  const { runner } = recorder(() => {
    throw exitError({ status: 1, stderr: "ERR_PNPM_EBADENGINE nope\n" });
  });

  const result = applyFix({ templateDir: dir, pm: "pnpm", runner });

  assert.equal(result.ok, false);
  assert.match(result.message, /ERR_PNPM_EBADENGINE/);
});

test("a hung install is cut off at the timeout and says so", (t) => {
  const dir = makeTemplate(t);
  const { runner } = recorder(() => {
    const err = new Error("spawnSync pnpm ETIMEDOUT");
    err.code = "ETIMEDOUT";
    err.signal = "SIGTERM";
    err.status = null;
    throw err;
  });

  const result = applyFix({ templateDir: dir, pm: "pnpm", runner });

  assert.equal(result.ok, false);
  assert.match(result.message, /timed out after 120s/);
});

test("a missing package manager is a clean message, not a stack trace", (t) => {
  const dir = makeTemplate(t);
  const { runner } = recorder(() => {
    throw spawnError("ENOENT");
  });

  const result = applyFix({ templateDir: dir, pm: "pnpm", runner });

  assert.equal(result.ok, false);
  assert.match(result.message, /could not run `pnpm`/);
});

test("a template without node_modules fails fast instead of spawning", (t) => {
  const dir = makeTemplate(t, { nodeModules: false });
  const { calls, runner } = recorder("should not run");

  const result = applyFix({ templateDir: dir, pm: "pnpm", runner });

  assert.equal(result.ok, false);
  assert.equal(calls.length, 0);
  assert.match(result.message, /has no node_modules/);
});

/* -------------------------------------------------------------------- main */

test("--fix runs the install step and exits 0", (t) => {
  const dir = makeTemplate(t);
  const { calls, runner } = recorder((n) => {
    if (n === 1) throw exitError({ status: 1, stderr: STALE_OUTPUT });
    return "installed expected versions";
  });

  const { code, lines } = capture(() =>
    main(["--fix"], { templateDir: dir, rootDir: dir, env: {}, runner })
  );

  assert.equal(code, 0);
  assert.equal(calls.length, 2, "check first, fix second");
  assert.deepEqual(calls[1].args, ["expo", "install", "--fix"]);
  assert.equal(calls[1].opts.timeout, 120000);
  assert.ok(lines.some((l) => l.includes("fix applied")), "reports the fix");
});

test("stale packages without --fix exit 1 and never install", (t) => {
  const dir = makeTemplate(t);
  const { calls, runner } = recorder(() => {
    throw exitError({ status: 1, stderr: STALE_OUTPUT });
  });

  const { code } = capture(() =>
    main([], { templateDir: dir, rootDir: dir, env: {}, runner })
  );

  assert.equal(code, 1);
  assert.equal(calls.length, 1, "no fix attempt");
  assert.deepEqual(calls[0].args, ["expo", "install", "--check"]);
});

test("a clean check exits 0 without running the fix", (t) => {
  const dir = makeTemplate(t);
  const { calls, runner } = recorder("Checked 30 packages");

  const { code } = capture(() =>
    main(["--fix"], { templateDir: dir, rootDir: dir, env: {}, runner })
  );

  assert.equal(code, 0);
  assert.equal(calls.length, 1, "nothing to fix");
});

test("a failing install exits 2 and reports why", (t) => {
  const dir = makeTemplate(t);
  const { runner } = recorder((n) => {
    if (n === 1) throw exitError({ status: 1, stderr: STALE_OUTPUT });
    throw exitError({ status: 1, stderr: "install blew up" });
  });

  const { code, lines } = capture(() =>
    main(["--fix"], { templateDir: dir, rootDir: dir, env: {}, runner })
  );

  assert.equal(code, 2);
  assert.ok(lines.some((l) => l.includes("fix failed") && l.includes("install blew up")));
});

test("a probe that never runs exits 2 before touching the install step", (t) => {
  const dir = makeTemplate(t);
  const { calls, runner } = recorder(() => {
    throw spawnError("ENOENT");
  });

  const { code } = capture(() =>
    main(["--fix"], { templateDir: dir, rootDir: dir, env: {}, runner })
  );

  assert.equal(code, 2);
  assert.equal(calls.length, 1, "no fix attempt when the probe cannot run");
});

test("--check is a mode flag, not an extra argument for the expo CLI", (t) => {
  const dir = makeTemplate(t);
  const { calls, runner } = recorder("Checked 30 packages");

  capture(() => main(["--check", "--fix"], { templateDir: dir, rootDir: dir, env: {}, runner }));

  assert.deepEqual(calls[0].args, ["expo", "install", "--check"], "--check not duplicated");
});

test("other expo flags are forwarded to both the check and the fix", (t) => {
  const dir = makeTemplate(t);
  const { calls, runner } = recorder((n) => {
    if (n === 1) throw exitError({ status: 1, stderr: STALE_OUTPUT });
    return "ok";
  });

  capture(() =>
    main(["--fix", "--verbose"], { templateDir: dir, rootDir: dir, env: {}, runner })
  );

  assert.deepEqual(calls[0].args, ["expo", "install", "--check", "--verbose"]);
  assert.deepEqual(calls[1].args, ["expo", "install", "--fix", "--verbose"]);
});
