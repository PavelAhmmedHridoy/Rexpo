/**
 * contain.js — path containment for everything the generator writes.
 *
 * Every destination the connectors, the watcher, the pull direction and the
 * config copier build is assembled from strings: a template root, a route, a
 * `specialFiles` `to:` name, a relative path from `path.relative`. Two things
 * can make such a path point outside the project even though its text looks
 * innocent:
 *
 *   1. `..` segments — `to: "../../.github/workflows/x"` in rexpo.config.js's
 *      specialFiles, or a route table entry derived from a hostile name.
 *   2. Symlinks — a symlinked ancestor (or a symlink at the destination) makes
 *      `path.join(projectRoot, "template/react/...)` resolve to a real file
 *      somewhere else entirely. `fs.writeFileSync` follows it, so an authored
 *      symlink in src/ (or a planted one in template/) turns a contained path
 *      into an arbitrary write — or, on the read side, an arbitrary read that
 *      then gets served by the dev server.
 *
 * This module is the one guard both sides share:
 *
 *   assertContainedDest(dest)  for absolute destinations the writers use
 *                              (io.js, mirror.js) — checks the path text AND
 *                              resolves every existing ancestor for symlinks
 *   containedIn(root, ...seg)  for segments a caller wants pinned under one
 *                              specific root (specialFiles' from/to)
 *
 * Both throw a plain Error with an actionable message; callers that handle
 * user configuration (the config connector) catch and warn instead of dying,
 * while the io layer lets it propagate — a write that cannot be proven
 * contained must not happen at all.
 *
 * Two roots are accepted, because the pipeline has two: the checkout this
 * tool ships in (PACKAGE_ROOT) and the one an invocation points at
 * (REXPO_ROOT, see paths.js). The CLI honours REXPO_ROOT while the connectors
 * still build paths from PACKAGE_ROOT, so until those are unified a write is
 * only contained when it lands inside one of the two.
 */

const fs = require("fs");
const path = require("path");
const { PACKAGE_ROOT, resolvePackageRoot } = require("./paths");

/** True when `target` is `root` itself or below it. */
function isInside(root, target) {
  const rel = path.relative(root, target);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

/** The roots a write is allowed to land in (deduped). */
function allowedRoots() {
  const roots = [PACKAGE_ROOT, resolvePackageRoot()];
  return roots.filter((root, index) => roots.indexOf(root) === index);
}

/**
 * Resolve `segments` under `root` and require the result to stay inside that
 * SAME root — stricter than assertContainedDest, for callers pinning a
 * user-supplied name to one directory (e.g. a specialFiles `to:` under
 * template/<target>/).
 *
 * @throws {Error} when the resolved path escapes `root`
 * @returns {string} the resolved absolute path
 */
function containedIn(root, ...segments) {
  const base = path.resolve(root);
  const candidate = path.resolve(base, ...segments);

  if (!isInside(base, candidate)) {
    throw new Error(`path escapes its root: ${segments.join("/")} -> ${candidate} (outside ${base})`);
  }

  return candidate;
}

/**
 * Validate an absolute destination before it is written or deleted.
 *
 * Checks, in order:
 *   - the resolved path text lies inside one of the allowed roots;
 *   - if the destination exists and is a symlink, refuse outright — the write
 *     would land at the link target, wherever that is;
 *   - the deepest existing ancestor is realpath-resolved, so a symlinked
 *     parent directory that resolves outside the project is caught before a
 *     single byte is written.
 *
 * @throws {Error} when the destination cannot be proven contained
 * @returns {string} the resolved absolute destination
 */
function assertContainedDest(dest) {
  const abs = path.resolve(dest);
  const roots = allowedRoots();
  const root = roots.find((candidate) => isInside(candidate, abs));

  if (!root) {
    throw new Error(`refusing to write outside the project: ${abs}`);
  }

  let existing = null;
  try {
    existing = fs.lstatSync(abs);
  } catch {
    // Destination does not exist yet — validate the ancestry instead.
  }

  if (existing) {
    if (existing.isSymbolicLink()) {
      throw new Error(`refusing to write through a symlink: ${abs}`);
    }
    const real = fs.realpathSync(abs);
    if (!roots.some((candidate) => isInside(candidate, real))) {
      throw new Error(`refusing to write through a symlink out of the project: ${abs} -> ${real}`);
    }
    return abs;
  }

  let ancestor = path.dirname(abs);
  while (!fs.existsSync(ancestor)) {
    const parent = path.dirname(ancestor);
    if (parent === ancestor) break;
    ancestor = parent;
  }

  if (fs.existsSync(ancestor)) {
    const real = fs.realpathSync(ancestor);
    if (!roots.some((candidate) => isInside(candidate, real))) {
      throw new Error(
        `refusing to write through a symlinked directory out of the project: ${abs} (via ${ancestor} -> ${real})`
      );
    }
  }

  return abs;
}

/** True when the path is itself a symlink (the link, not its target). */
function isSymlink(p) {
  try {
    return fs.lstatSync(p).isSymbolicLink();
  } catch {
    return false;
  }
}

module.exports = { isInside, allowedRoots, containedIn, assertContainedDest, isSymlink };
