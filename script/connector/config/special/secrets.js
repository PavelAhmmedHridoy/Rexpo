/**
 * connector/config/special/secrets.js — the env-key warning scanner.
 *
 * Vite inlines `VITE_*` and Expo inlines `EXPO_PUBLIC_*` into the client
 * bundle; by contract those are public. Every OTHER key in an env file is
 * server-side-only — yet the file still lands in a template directory that
 * may be committed, served by the dev server, or swept into build artifacts.
 *
 * Before a `.env*` file is copied, this module scans its KEY NAMES for
 * secret-shaped identifiers and warns once per file per run. Values are
 * never logged, only the key names, and the warning names the exact
 * `specialFiles.<target>.exclude` remediation.
 */

const fs = require("fs");
const path = require("path");

/** Env keys that must never be baked into a shippable template silently. */
const SECRET_KEY_RE =
  /^(?:[A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PASSPHRASE|PRIVATE[_-]?KEY|API[_-]?KEY|ACCESS[_-]?KEY|CREDENTIAL)[A-Z0-9_]*)$/i;

/** Prefixes whose values are, by contract, public once bundled. */
const PUBLIC_PREFIXES = ["VITE_", "EXPO_PUBLIC_"];

/** Files already warned about this run, so a live watcher stays readable. */
const warnedSecretFiles = new Set();

/**
 * Extract the secret-looking key names from env file text.
 * Exported separately so it can be unit-tested without touching the fs.
 *
 * @param {string} text
 * @returns {string[]} key names (never values)
 */
function riskyKeysIn(text) {
  const risky = [];

  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;

    const key = trimmed.slice(0, eq).trim();
    if (PUBLIC_PREFIXES.some((prefix) => key.startsWith(prefix))) continue;
    if (SECRET_KEY_RE.test(key)) risky.push(key);
  }

  return risky;
}

/**
 * Warn when an env-style file carries secret-looking keys into a template.
 * Names only are logged; values never are. No-op for non-env files, for
 * files already warned about, and for files that are unreadable (the copy
 * itself reports that).
 *
 * @param {string} from - absolute path of the source env file
 * @param {string} template - "react" | "expo"
 */
function warnOnSecretKeys(from, template) {
  if (!path.basename(from).startsWith(".env")) return;
  if (warnedSecretFiles.has(from)) return;

  let text;
  try {
    text = fs.readFileSync(from, "utf-8");
  } catch {
    return;
  }

  const risky = riskyKeysIn(text);
  if (risky.length === 0) return;

  warnedSecretFiles.add(from);

  console.warn(
    `[connector/config] ${path.basename(from)} -> template/${template}: ` +
      `secret-looking key(s): ${risky.join(", ")} (values not shown).\n` +
      `  Only VITE_* (web) / EXPO_PUBLIC_* (native) values are public by contract — every other\n` +
      `  key in an env file must stay server-side. Add the file to specialFiles.${template}.exclude\n` +
      `  (or remove the key) if it is a real secret.`
  );
}

module.exports = { warnOnSecretKeys, riskyKeysIn, SECRET_KEY_RE, PUBLIC_PREFIXES };