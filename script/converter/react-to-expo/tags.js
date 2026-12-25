/**
 * converter/react-to-expo/tags.js — the Expo / React Native tag tables.
 *
 * The tables and lookup now live in the dedicated translation module
 * `../mapper/tags.js` (the single source of truth for web -> native element
 * mapping). This file stays the direction's require path so existing
 * consumers (`./jsx.js`, `./transform.js`, `../directions.js`, `./index.js`)
 * are unchanged.
 *
 * Data only, no transformation logic; `./jsx.js` consumes these tables
 * through `../mapper`'s `mapTag` / `mapAttributes`.
 */

module.exports = require("../mapper/tags");