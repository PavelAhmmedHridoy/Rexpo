/**
 * connector/single-file.js — Stage 2's live path: one changed file in, one
 * (or two) template files out.
 *
 * Used by the watcher on every debounced change. Unlike the full sync pass,
 * this routes a single absolute path by asking the central resolver where it
 * belongs, then converts (or unlinks) it in each enabled template:
 *
 *   relativePathFor()   absolute path -> path relative to the folder a
 *                       connector's pattern is written against (src/, sr/,
 *                       or the project root)
 *   syncSingleFile()    convert + write one file into every enabled template
 *   removeSingleFile()  delete one file's outputs from every enabled template
 *
 * A file that resolves to no template (or lies outside the project) returns
 * false so the watcher's raw-copy fallback can try — that is what keeps a
 * plain `src/data.json` landing 1:1 while `src/@pages/[id].tsx` goes through
 * the route connectors.
 */

const fs = require("fs");
const path = require("path");
const { convertFile, directionOptions } = require("../converter");
const {
  getTargetPath,
  isDynamicFolderPath,
} = require("./resolver");
const { getSemanticKind } = require("./semantic");
const { getConnectorTransform } = require("./loader");

/**
 * Route-relative path for a changed file, relative to the folder its
 * connector's pattern is written against.
 * Checks both src/ and sr/ directories.
 *
 * @param {string} absPath
 * @param {string} packageRoot
 * @returns {string|null} null when the file lives outside the project root
 */
function relativePathFor(absPath, packageRoot) {
  // Check src/ first
  const srcDir = path.join(packageRoot, "src");
  const fromSrc = path.relative(srcDir, absPath);
  if (fromSrc && !fromSrc.startsWith("..")) return fromSrc;

  // Check sr/ second (for Expo-focused source files)
  const srDir = path.join(packageRoot, "sr");
  const fromSr = path.relative(srDir, absPath);
  if (fromSr && !fromSr.startsWith("..")) return fromSr;

  // Check project root
  const fromRoot = path.relative(packageRoot, absPath);
  if (fromRoot && !fromRoot.startsWith("..")) return fromRoot;

  return null;
}

/** The connector name a relative path syncs under (for log lines). */
function connectorNameFor(relative) {
  return (
    getSemanticKind(relative) ||
    (isDynamicFolderPath(relative) ? "dynamic" : "ordinary")
  );
}

/**
 * Sync a single changed source file to its correct location in every
 * enabled template, using the CENTRAL RESOLVER for routing.
 *
 * Each template is isolated: a conversion failure in one logs and continues
 * to the other, so a syntax error in a web-only transform does not stop the
 * native copy from landing.
 *
 * @param {string} absPath - Absolute path of the changed file.
 * @param {object} config - rexpo.config.js
 * @param {string} packageRoot - Project root
 * @returns {boolean} true if the file was routed and handled; false otherwise.
 */
function syncSingleFile(absPath, config, packageRoot) {
  const relative = relativePathFor(absPath, packageRoot);

  if (!relative) return false;

  const templates = ["react", "expo"].filter((t) => config.deploy?.[t]);

  for (const template of templates) {
    const targetPath = getTargetPath(relative, template, packageRoot);
    if (!targetPath) continue;

    const dest = path.join(packageRoot, targetPath);
    const destDir = path.dirname(dest);
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

    const connectorName = connectorNameFor(relative);

    try {
      convertFile(absPath, dest, {
        ...directionOptions(config.source, template),
        transform: getConnectorTransform(connectorName),
      });
      console.log(`[connector/${connectorName}] ${relative} -> ${targetPath}`);
    } catch (err) {
      console.error(`[connector/${connectorName}] Failed: ${err.message}`);
      if (process.env.DEBUG) console.error(err);
    }
  }

  return templates.length > 0;
}

/**
 * Remove a single changed source file's synced output from every enabled
 * template.
 *
 * @param {string} absPath - Absolute path of the removed file.
 * @param {object} config - rexpo.config.js
 * @param {string} packageRoot - Project root
 * @returns {boolean} true if the file was routed and handled.
 */
function removeSingleFile(absPath, config, packageRoot) {
  const relative = relativePathFor(absPath, packageRoot);
  if (!relative) return false;

  const templates = ["react", "expo"].filter((t) => config.deploy?.[t]);

  for (const template of templates) {
    const targetPath = getTargetPath(relative, template, packageRoot);
    if (!targetPath) continue;

    const dest = path.join(packageRoot, targetPath);
    if (fs.existsSync(dest)) {
      try {
        fs.unlinkSync(dest);
        console.log(
          `[connector/${connectorNameFor(relative)}] removed ${targetPath}`
        );
      } catch (err) {
        console.error(
          `[connector/${connectorNameFor(relative)}] failed to remove ${targetPath}: ${err.message}`
        );
      }
    }
  }

  return templates.length > 0;
}

module.exports = { relativePathFor, syncSingleFile, removeSingleFile };