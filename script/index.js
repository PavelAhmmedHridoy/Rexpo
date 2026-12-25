#!/usr/bin/env node
/**
 * script/index.js — thin wrapper around the real entry point.
 *
 * Root package.json "main" is script/src/index.js, and script/package.json
 * "main" is src/index.js, so:
 *   - node script/src/index.js  runs the full script pipeline
 *   - node script/index.js      stays a useful alias for the same entry
 *   - require("script/index.js") returns { main } with no auto-run
 *
 * All long-running logic lives in script/src/index.js; this file is only
 * forwarding. Do not add new pipeline code here.
 */

const { main } = require("./src/index.js");

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error(`[script/index] unexpected error: ${err.message}`);
    if (process.env.DEBUG) {
      console.error(err);
    }
    process.exitCode = 1;
  }
}

module.exports = { main };
