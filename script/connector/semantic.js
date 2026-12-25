/**
 * connector/semantic.js — the reserved semantic route patterns.
 *
 * Three source paths have their own dedicated connectors ([app], [layout],
 * [pages]) because each lands somewhere no generic route would guess.
 * Everything else is dynamic or ordinary — there is no registry of common
 * folder names (see connector/resolver/ for that classification).
 */

/**
 * Reserved semantic patterns that have their own dedicated connectors.
 * These are the ONLY hardcoded patterns — everything else is dynamic.
 */
const SEMANTIC_PATTERNS = {
  app: /^@app\.(tsx|ts|jsx|js)$/,           // src/@app.tsx
  layout: /^@layout\.(tsx|ts|jsx|js)$/,     // src/@layout.tsx
  pages: /^@pages\//,                        // src/@pages/...
};

/**
 * Check if a relative path is a reserved semantic path.
 *
 * @param {string} relativePath - relative to src/ or project root
 * @returns {string|null} the semantic kind ("app", "layout", "pages") or null
 */
function getSemanticKind(relativePath) {
  if (SEMANTIC_PATTERNS.app.test(relativePath)) return "app";
  if (SEMANTIC_PATTERNS.layout.test(relativePath)) return "layout";
  if (SEMANTIC_PATTERNS.pages.test(relativePath)) return "pages";
  return null;
}

module.exports = { SEMANTIC_PATTERNS, getSemanticKind };