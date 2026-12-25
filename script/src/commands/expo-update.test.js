/**
 * expo-update.test.js — the wrapper's flag allowlist.
 *
 * The wrapper only strips what it owns (`--skip-check`, `--no-check`): the
 * expo modes `--fix` / `--check` must survive the trip down to
 * script/expo-update/, which is where the fix step used to be skipped. This
 * pins that split so a future "sanitize the argv" change cannot swallow
 * `--fix` again.
 */

const test = require("node:test");
const assert = require("node:assert/strict");

const { forwardArgs, WRAPPER_FLAGS } = require("./expo-update");

test("--fix and --check are forwarded to the runner", () => {
  assert.deepEqual(forwardArgs(["--fix"]), ["--fix"]);
  assert.deepEqual(forwardArgs(["--check"]), ["--check"]);
  assert.deepEqual(forwardArgs(["--fix", "--check"]), ["--fix", "--check"]);
});

test("wrapper-only flags are stripped before forwarding", () => {
  assert.deepEqual(forwardArgs(["--skip-check", "--fix"]), ["--fix"]);
  assert.deepEqual(forwardArgs(["--no-check"]), []);
  assert.ok(WRAPPER_FLAGS.has("--skip-check") && WRAPPER_FLAGS.has("--no-check"));
});

test("any other expo flag passes through untouched, in order", () => {
  assert.deepEqual(forwardArgs(["--verbose", "--fix", "--json"]), [
    "--verbose",
    "--fix",
    "--json",
  ]);
  assert.deepEqual(forwardArgs([]), []);
});

test("cmdExpoUpdate is exported as a function", () => {
  const { cmdExpoUpdate } = require("./expo-update");
  assert.equal(typeof cmdExpoUpdate, "function");
});
