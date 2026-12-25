/**
 * watcher/check/bundle-files.js — preflight check 3: generated manifests are
 * still generated from the root bundle.
 *
 * Each generated manifest in the target template must be byte-identical to
 * what [config].js would write from `package.expo` / `tsconfig.expo` (or the
 * `expo` array entry). A file hand-edited or replaced by a fresh scaffold is
 * out of step with the root, and the watcher would then overwrite it with
 * stale output.
 *
 * The comparison is derived at runtime, so customising package.expo /
 * tsconfig.expo is picked up without touching this file. It is the same
 * comparison doctor's checks/bundle-files.js performs, run at watcher
 * startup instead.
 */

const fs = require("fs");
const path = require("path");
const {
  readTargetConfig,
  bundleEntryJson,
  BUNDLES,
} = require("../../connector/[config]");
const { errorRed, okGreen } = require("../../support/log");

/**
 * Check 3: each generated manifest in the target template still matches the
 * root bundle entry it is generated from.
 *
 * @param {string} template - "react" | "expo"
 * @param {string} packageRoot
 * @returns {boolean} true when every bundle file is in step
 */
function checkBundleFiles(template, packageRoot) {
  let allOk = true;

  for (const fileName of BUNDLES) {
    const dest = path.join(packageRoot, "template", template, fileName);
    const resolved = readTargetConfig(fileName, template, packageRoot);

    // No source at all: reported by doctor / [config].js, not duplicated here.
    if (!resolved) continue;

    const expected = bundleEntryJson(resolved.entry);

    if (!fs.existsSync(dest)) {
      errorRed(
        `[watcher/check] FAIL: template/${template}/${fileName} does not exist.\n` +
          `  It is generated from \`${resolved.source}\` — run \`rexpo sync\` once to create it.`
      );
      allOk = false;
      continue;
    }

    let actual;
    try {
      actual = fs.readFileSync(dest, "utf-8");
    } catch (err) {
      errorRed(
        `[watcher/check] FAIL: template/${template}/${fileName} is not readable (${err.message}).`
      );
      allOk = false;
      continue;
    }

    if (actual !== expected) {
      errorRed(
        `[watcher/check] FAIL: template/${template}/${fileName} is not generated from the root bundle — ` +
          `it differs from \`${resolved.source}\`.\n` +
          "  The watcher overwrites it from the root on every change, so a hand-edit\n" +
          "  or a replaced scaffold would be silently reverted. Run `rexpo sync` to\n" +
          "  regenerate it from the root, or move the customisation into the root bundle."
      );
      allOk = false;
      continue;
    }

    okGreen(
      `[watcher/check] ok: template/${template}/${fileName} matches \`${resolved.source}\``
    );
  }

  return allOk;
}

module.exports = { checkBundleFiles };