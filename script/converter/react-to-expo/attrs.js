/**
 * converter/react-to-expo/attrs.js — the native prop rewrites.
 *
 * The per-element attribute rules now live in the dedicated translation
 * module `../mapper/attributes.js`, together with the generic renames
 * (`onClick` -> `onPress`) and the guarded `className` -> `style` rule.
 * This file stays the direction's require path so existing consumers are
 * unchanged.
 *
 * The reverse rules (`convertWebAttrs`) live in `../expo-to-react/attrs.js`.
 */

module.exports = require("../mapper/attributes");