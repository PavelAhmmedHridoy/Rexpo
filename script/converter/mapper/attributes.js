/**
 * converter/mapper/attributes.js — the web → native ATTRIBUTE translation.
 *
 * One function, `mapAttributes(tagName, rn, attrs)`, applies every rule a
 * converted element needs, in the one order that works:
 *
 *   1. Pressable promotion — a `View`/`Text` carrying `onClick` becomes a
 *      `Pressable`, because a View with onPress never fires.
 *   2. Generic renames — `onClick` -> `onPress` (checked BEFORE the rename
 *      so step 1 can still see the original spelling; the converter's global
 *      sweep catches handlers written outside JSX too).
 *   3. `className` -> `style` — guarded: NativeWind consumes `className`
 *      with Tailwind class strings directly (its contract, on this
 *      framework's native template), so string classNames are KEPT. Only
 *      object values are translated to `style`, which is where React Native
 *      expects them:  `className={styles.box}` / `className={{ flex: 1 }}`
 *                 ->  `style={styles.box}`   / `style={{ flex: 1 }}`
 *   4. Per-element rules — `img` src -> `{ uri }`, `input type` ->
 *      keyboardType, `<a target="_blank">` dropped, `textarea` gets
 *      `multiline`.
 *
 * Error handling contract: `mapAttributes` NEVER throws. Anything unexpected
 * (a malformed attrs string, a weird expression) is caught, logged as one
 * clear `[mapper]` warning naming the element, and the attributes are
 * returned exactly as authored — the build continues, the file is written
 * once (never duplicated), and the warning tells the author where to look.
 */

const { INPUT_TYPE_MAP, PRESSABLE_REPLACEMENTS, hasOwn } = require("./tags");

/**
 * Generic attribute renames that apply to every mapped element.
 * Only lowercase host-tag equivalents — component props (`onClick` on a
 * custom component) are the component's own contract, not ours.
 */
const ATTRIBUTE_MAP = {
  onClick: "onPress",
};

/**
 * `<img src="a.png">` -> `<Image source={{ uri: "a.png" }}>`.
 * `alt` becomes an a11y label — React Native has no alt attribute.
 */
function convertImageAttrs(attrs) {
  let next = attrs;

  // Static string source -> `{ uri }`, which is what RN's Image expects.
  next = next.replace(/\bsrc\s*=\s*(["'])([^"']*)\1/g, 'source={{ uri: "$2" }}');
  // `src={expr}` is assumed to already be an RN source object.
  next = next.replace(/\bsrc\s*=/g, "source=");
  next = next.replace(/\balt\s*=/g, "accessibilityLabel=");

  return next;
}

/** `<input type="email">` -> `<TextInput keyboardType="email-address" />`. */
function convertInputAttrs(attrs) {
  const typeMatch = /\btype\s*=\s*(["'])([^"']*)\1/.exec(attrs);
  const next = attrs.replace(/\s*\btype\s*=\s*(["'])[^"']*\1/, "");

  if (!typeMatch) return next;

  if (!hasOwn(INPUT_TYPE_MAP, typeMatch[2].toLowerCase())) return next;

  const mapped = INPUT_TYPE_MAP[typeMatch[2].toLowerCase()];
  const props = Object.entries(mapped)
    .map(([key, value]) => (value === true ? key : `${key}="${value}"`))
    .join(" ");

  // `attrs` keeps the space before a self-closing `/>`; drop it before appending.
  return `${next.replace(/\s+$/, "")} ${props}`;
}

/** `<a href="/x">` -> `<Link href="/x">` (expo-router keeps `href`). */
function convertLinkAttrs(attrs) {
  return attrs.replace(/\s+target\s*=\s*(["'])_blank\1/g, "");
}

/** `<textarea>` has no wrapping single-line equivalent; RN needs multiline. */
function convertTextareaAttrs(attrs) {
  if (/\bmultiline\b/.test(attrs)) return attrs;
  return `${attrs.replace(/\s+$/, "")} multiline`;
}

/**
 * `className` -> `style` for object values only.
 *
 * String classNames stay: this framework's native template runs NativeWind,
 * whose whole contract is `className="tailwind classes"` on React Native
 * components (and the platform macros append to className, see
 * converter/macro/attrs.js). Rewriting a class string to `style` would
 * produce `style="flex-1"`, which React Native rejects at runtime.
 *
 * An object value is the generic-RN shape the author meant, and `style` is
 * where React Native reads it:
 *
 *   className={styles.box}       -> style={styles.box}
 *   className={{ flex: 1 }}      -> style={{ flex: 1 }}
 *   className="flex-1"           -> kept (NativeWind)
 *   className={`flex ${x}`}      -> kept (NativeWind)
 *
 * @param {string} attrs
 * @returns {string}
 */
function convertClassNameAttrs(attrs) {
  return attrs.replace(
    /\bclassName\s*=\s*\{\s*(styles\.[A-Za-z0-9_$]+|\{)/g,
    (_match, opener) => {
      if (opener.startsWith("styles.")) return `style={${opener}`;
      // Object literal opener: the `{` was consumed, re-add both braces.
      return `style={{`;
    }
  );
}

/** Generic renames for one element's attributes. */
function renameGenericAttrs(attrs) {
  let next = attrs;
  for (const [from, to] of Object.entries(ATTRIBUTE_MAP)) {
    // Word-boundary replace of `from=` only (not text content or strings
    // that merely contain the word).
    next = next.replace(new RegExp(`\\b${from}(?=\\s*=)`, "g"), to);
  }
  return next;
}

/**
 * Translate one element's attributes (and its component, when an attribute
 * forces a swap — View/Text with onClick -> Pressable).
 *
 * @param {string} tagName - the element as authored ("div", "button", ...)
 * @param {string} rn - the component `mapTag` resolved for it
 * @param {string} attrs - the raw attribute text (leading space included)
 * @returns {{attrs: string, rn: string}} never throws; on any unexpected
 *   failure it warns with the element name and returns the inputs unchanged
 */
function mapAttributes(tagName, rn, attrs) {
  try {
    let component = rn;
    let out = attrs;

    // 1. Pressable promotion — decided while `onClick` is still spelled that way.
    if (/\bonClick\b/.test(out) && PRESSABLE_REPLACEMENTS.has(component)) {
      component = "Pressable";
    }

    // 2. Generic renames (onClick -> onPress, ...).
    out = renameGenericAttrs(out);

    // 3. className -> style (object values only; strings are NativeWind's).
    out = convertClassNameAttrs(out);

    // 4. Per-element rules, keyed off the component the tag became.
    if (component === "Image") out = convertImageAttrs(out);
    if (component === "Link") out = convertLinkAttrs(out);
    if (component === "TextInput") out = convertInputAttrs(out);
    if (tagName === "textarea") out = convertTextareaAttrs(out);

    return { attrs: out, rn: component };
  } catch (err) {
    // A failure here must never abort the build or skip the file write: the
    // attributes pass through as authored and the author gets one line
    // naming the element to look at.
    console.warn(
      `[mapper] attribute translation failed for <${tagName}> — attributes kept as authored: ${err.message}`
    );
    if (process.env.DEBUG) console.error(err);
    return { attrs, rn };
  }
}

module.exports = {
  ATTRIBUTE_MAP,
  mapAttributes,
  convertImageAttrs,
  convertInputAttrs,
  convertLinkAttrs,
  convertTextareaAttrs,
  convertClassNameAttrs,
  renameGenericAttrs,
};