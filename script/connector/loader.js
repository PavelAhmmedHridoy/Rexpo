/**
 * connector/loader.js — discovering the connector files in this folder.
 *
 * Connectors are `[route].js` files at the top of connector/: each exports a
 * pattern plus a getTargetPath (and optionally a sync / transform hook).
 * Three consumers read them from different angles and each gets its own
 * function here — the filesystem scanning used to be copy-pasted inside
 * index.js three times over:
 *
 *   loadConnectors()         every connector, for a full sync pass
 *   loadPatternConnectors()  only pattern + getTargetPath ones, for callers
 *                            that route a single path themselves
 *   getConnectorTransform()  the optional post-conversion hook for one
 *                            connector, used by the single-file sync
 */

const fs = require("fs");
const path = require("path");

const CONNECTOR_DIR = __dirname;

/** Strip the `[...]` decoration and `.js` from a connector file name. */
function connectorName(file) {
  return file.replace(/\[|\{|]/g, "").replace(".js", "");
}

/** The `[route].js` files at the top of this folder. */
function connectorFiles() {
  return fs
    .readdirSync(CONNECTOR_DIR)
    .filter((f) => f.startsWith("[") && f.endsWith("].js"));
}

/**
 * Load all connector files from this directory.
 *
 * @returns {object[]} Array of connector configs, each tagged with `name`
 */
function loadConnectors() {
  const connectors = [];

  for (const file of connectorFiles()) {
    if (file === "index.js") continue;
    try {
      const connector = require(path.join(CONNECTOR_DIR, file));
      connectors.push({ name: connectorName(file), ...connector });
    } catch (err) {
      // One broken connector must not take down the whole pass — report it
      // and let the remaining routes sync; syncConnectors counts the gap.
      console.error(
        `[connector] failed to load ${file}: ${err.message}`
      );
      if (process.env.DEBUG) console.error(err);
    }
  }

  return connectors;
}

/**
 * Load only the "pattern" connectors — the ones that declare a RegExp source
 * pattern plus a getTargetPath(relativePath, template) function (app, layout,
 * pages, components, hooks, lib, styles, utils, global-css, assets).
 *
 * @returns {object[]} [{ name, pattern, getTargetPath, transform }]
 */
function loadPatternConnectors() {
  const result = [];

  for (const file of connectorFiles()) {
    try {
      const mod = require(path.join(CONNECTOR_DIR, file));
      if (typeof mod.getTargetPath !== "function") continue;

      const pattern = Object.values(mod).find((v) => v instanceof RegExp);
      if (!pattern) continue;

      result.push({
        name: connectorName(file),
        pattern,
        getTargetPath: mod.getTargetPath,
        transform:
          typeof mod.transform === "function" ? mod.transform : undefined,
      });
    } catch (err) {
      console.error(`[connector] failed to load ${file}: ${err.message}`);
      if (process.env.DEBUG) console.error(err);
    }
  }

  return result;
}

/**
 * Get the transform hook for a connector, if any.
 *
 * @param {string} connectorName
 * @returns {function|null}
 */
function getConnectorTransform(name) {
  try {
    const connectorPath = path.join(CONNECTOR_DIR, `[${name}].js`);
    if (!fs.existsSync(connectorPath)) return null;

    const connector = require(connectorPath);
    return typeof connector.transform === "function" ? connector.transform : null;
  } catch {
    // No transform (or an unloadable one) — the caller converts without it.
    return null;
  }
}

module.exports = { loadConnectors, loadPatternConnectors, getConnectorTransform };