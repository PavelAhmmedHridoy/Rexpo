/**
 * io.js — filesystem helpers shared by the generator.
 *
 * Everything the generator writes goes through here, because rewriting a file
 * with identical content is not free: it bumps the mtime, and that is enough
 * for Vite and Metro to treat the file as changed.
 *
 * The visible symptom of getting this wrong is Metro printing
 * "Detected a change in metro.config.js. Restart the server to see the new
 * results." on a sync that changed nothing, invalidating its transform cache,
 * and a bundle in flight stalling near the end — which looks exactly like a
 * build hanging at 99%.
 *
 * Writing only on a real difference makes a repeated sync a true no-op, so
 * re-running `rexpo start` next to a live server is safe.
 */

const fs = require("fs");
const path = require("path");
const { assertContainedDest } = require("./support/contain");

/** Ensure the parent directory of `dest` exists. */
function ensureDir(dest) {
  const dir = path.dirname(dest);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

/**
 * Write string `content` to `dest` only when it differs from what is there.
 *
 * @returns {boolean} true when the file was actually written
 */
function writeIfChanged(dest, content) {
  try {
    if (fs.existsSync(dest) && fs.readFileSync(dest, "utf-8") === content) return false;
  } catch {
    // Unreadable destination — fall through and write it.
  }

  // Containment first: a destination assembled from config values or route
  // names must never escape the project (see support/contain.js).
  const target = assertContainedDest(dest);
  ensureDir(target);
  atomicWrite(target, content);
  return true;
}

/**
 * Write via a same-directory temp file + rename, so an interrupted write can
 * never leave a half-written package.json / tsconfig.json behind.
 */
function atomicWrite(target, data) {
  const tmp = `${target}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, target);
  } catch (err) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      // The temp file never landed — nothing to clean up.
    }
    throw err;
  }
}

/**
 * Copy `src` to `dest` only when the bytes differ. Buffer-based, so it is
 * correct for binary assets as well as config files.
 *
 * @returns {boolean} true when the file was actually written
 */
function copyFileIfChanged(src, dest) {
  // A symlinked source is an arbitrary-read primitive: `src/@components/x.tsx`
  // pointing at /etc/passwd (or ~/.ssh/id_rsa) would be read here and copied
  // into a template the dev server serves. Refuse it.
  try {
    if (fs.lstatSync(src).isSymbolicLink()) {
      console.error(`[io] refusing to copy through a symlink: ${src}`);
      return false;
    }
  } catch (err) {
    console.error(`[io] Failed to stat ${src}: ${err.message}`);
    return false;
  }

  let from;
  try {
    from = fs.readFileSync(src);
  } catch (err) {
    console.error(`[io] Failed to read ${src}: ${err.message}`);
    return false;
  }

  try {
    if (fs.existsSync(dest) && fs.readFileSync(dest).equals(from)) return false;
  } catch {
    // Unreadable destination — fall through and write it.
  }

  const target = assertContainedDest(dest);
  ensureDir(target);
  atomicWrite(target, from);
  return true;
}

module.exports = { writeIfChanged, copyFileIfChanged, ensureDir };
