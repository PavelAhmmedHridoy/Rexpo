/**
 * connector/config/special/copy.js — writing one special file into a template.
 *
 * Both ends of every entry are pinned inside the project before a byte is
 * read: `from` must stay under the project root, `to` under this specific
 * template. rexpo.config.js is user-supplied, and an entry like
 * `{ from: "../../.env", to: "../../../.github/workflows/x" }` would
 * otherwise read and write outside the tree with no guard anywhere.
 *
 * Missing sources are silent — a file the user listed is often created only
 * later, and warning once per sync per template for a `.env` that may never
 * exist is noise. Unsafe entries are also non-fatal: they are skipped with a
 * warning so one bad config line cannot stop the rest of the sync.
 */

const fs = require("fs");
const { copyFileIfChanged } = require("../../../io");
const { containedIn } = require("../../../support/contain");
const { warnOnSecretKeys } = require("./secrets");

/**
 * Copy one file into its template, verbatim.
 *
 * @param {string} packageRoot - Project root
 * @param {string} template - "react" | "expo"
 * @param {{from:string,to:string}} entry - root-relative names
 * @returns {boolean} true when the file was written
 */
function copySpecialFile(packageRoot, template, entry) {
  // Both ends are pinned: `from` must stay inside the project, `to` inside
  // this template.
  let from;
  let to;
  try {
    from = containedIn(packageRoot, entry.from);
    to = containedIn(packageRoot, "template", template, entry.to);
  } catch (err) {
    console.warn(
      `[connector/config] [${template}] unsafe specialFiles entry skipped: ${err.message}`
    );
    return false;
  }

  if (!fs.existsSync(from)) return false;

  warnOnSecretKeys(from, template);

  try {
    return copyFileIfChanged(from, to);
  } catch (err) {
    console.error(
      `[connector/config] [${template}] failed to copy ${entry.from}: ${err.message}`
    );
    if (process.env.DEBUG) console.error(err);
    return false;
  }
}

module.exports = { copySpecialFile };