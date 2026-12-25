/**
 * converter/mapper/tags.js — the web → native TAG translation table.
 *
 * The single source of truth for mapping HTML/React elements to their Expo /
 * React Native equivalents. Data plus one safe lookup function; the JSX walk
 * (`react-to-expo/jsx.js`) calls `mapTag()` instead of indexing the table
 * itself, so every consumer gets the same prototype-safe, never-throwing
 * behaviour:
 *
 *   div                       -> View        (layout)
 *   span, p, h1..h6, li, ...  -> Text        (text)
 *   button                    -> Pressable   (TouchableOpacity is the
 *                                             equivalent alternative; the
 *                                             walker promotes View/Text with
 *                                             onClick to Pressable too)
 *   img                       -> Image
 *   input, textarea           -> TextInput
 *   a                         -> Link        (expo-router)
 *
 * Lookup rules:
 *   - Only lowercase HTML tags are mapped — custom React components
 *     (`<StatsCard />`) pass through verbatim and report status "custom".
 *   - An unmapped lowercase tag reports status "unknown": the walker emits it
 *     as authored and the converter warns once per file (a DOM element
 *     surviving into React Native is a runtime `View config` error, but a
 *     hard failure would abort the build on a tag the author may fix in the
 *     next minute).
 *   - The lookup is `hasOwnProperty`-guarded, so a source tag named
 *     `constructor` or `__proto__` cannot resolve to an inherited object
 *     (which would have corrupted the generated output).
 */

/** React Native components are imported from here. */
const RN_PACKAGE = "react-native";

/** Components that come from external packages. */
const COMPONENT_PACKAGE = {
  Link: "expo-router",
};

/**
 * HTML tag -> React Native component.
 *
 * Only lowercase HTML tags are mapped.
 * Custom React components such as <StatsCard /> are untouched.
 */
const TAG_MAP = {
  // Layout
  html: "View",
  body: "View",
  div: "View",
  main: "View",
  section: "View",
  header: "View",
  footer: "View",
  nav: "View",
  aside: "View",
  article: "View",
  ul: "View",
  ol: "View",
  form: "View",
  select: "View",
  fieldset: "View",
  figure: "View",
  address: "View",
  details: "View",
  blockquote: "View",
  hr: "View",
  table: "View",
  thead: "View",
  tbody: "View",
  tfoot: "View",
  tr: "View",
  dl: "View",

  // Text
  span: "Text",
  p: "Text",
  h1: "Text",
  h2: "Text",
  h3: "Text",
  h4: "Text",
  h5: "Text",
  h6: "Text",
  li: "Text",
  label: "Text",
  option: "Text",
  code: "Text",
  pre: "Text",
  strong: "Text",
  em: "Text",
  small: "Text",
  legend: "Text",
  figcaption: "Text",
  caption: "Text",
  th: "Text",
  td: "Text",
  dt: "Text",
  dd: "Text",
  b: "Text",
  i: "Text",
  u: "Text",
  s: "Text",
  mark: "Text",
  abbr: "Text",
  time: "Text",
  summary: "Text",

  // Interactive
  button: "Pressable",
  a: "Link",

  // Media
  img: "Image",

  // Form controls
  input: "TextInput",
  textarea: "TextInput",
};

/**
 * Components that should become Pressable when they have
 * an interaction/press handler.
 */
const PRESSABLE_REPLACEMENTS = new Set(["View", "Text"]);

/**
 * React Native components that cannot directly contain
 * bare string children.
 *
 * IMPORTANT:
 * This set applies ONLY to JSX CHILDREN.
 * It must never be used against JSX attributes.
 */
const NEEDS_TEXT_WRAPPER = new Set(["View", "Pressable"]);

/**
 * `<input type="...">` -> React Native props.
 *
 * Lookup is hasOwnProperty-guarded for the same reason as mapTag: a source
 * value of `constructor` must be treated as an unknown type, not as
 * Object's own `constructor`.
 */
const INPUT_TYPE_MAP = {
  password: {
    secureTextEntry: true,
  },

  email: {
    keyboardType: "email-address",
  },

  tel: {
    keyboardType: "phone-pad",
  },

  number: {
    keyboardType: "numeric",
  },

  url: {
    keyboardType: "url",
  },

  search: {
    returnKeyType: "search",
  },
};

/** True when the object literal owns `key` (no prototype lookups, ever). */
function hasOwn(table, key) {
  return Object.prototype.hasOwnProperty.call(table, key);
}

/**
 * Translate one element name to its React Native component.
 *
 * Never throws and never guesses: the result carries a `status` the caller
 * acts on.
 *
 * @param {string} tagName - the element name as authored
 * @returns {{name: string, rn: string|null, status: "mapped"|"custom"|"unknown"}}
 *   - `mapped`   lowercase HTML tag with a native equivalent (`rn` set)
 *   - `custom`   a component (`<StatsCard>`): emitted verbatim, `rn` null
 *   - `unknown`  a lowercase host tag with no mapping: emitted verbatim and
 *                worth a warning — it would reach React Native as an unknown
 *                host component
 */
function mapTag(tagName) {
  if (typeof tagName !== "string" || tagName.length === 0) {
    return { name: tagName, rn: null, status: "unknown" };
  }

  const isComponent = /^[A-Z]/.test(tagName);

  if (!isComponent && hasOwn(TAG_MAP, tagName)) {
    return { name: tagName, rn: TAG_MAP[tagName], status: "mapped" };
  }

  return { name: tagName, rn: null, status: isComponent ? "custom" : "unknown" };
}

/**
 * True when `component` cannot hold bare string children and its text
 * content must be wrapped in `<Text>` (React Native throws
 * "Text strings must be rendered within a <Text> component" otherwise).
 *
 * Applies to JSX children only — never to attributes.
 *
 * @param {string|null} rn
 * @returns {boolean}
 */
function needsTextWrapper(rn) {
  return rn != null && NEEDS_TEXT_WRAPPER.has(rn);
}

module.exports = {
  RN_PACKAGE,
  COMPONENT_PACKAGE,
  TAG_MAP,
  PRESSABLE_REPLACEMENTS,
  NEEDS_TEXT_WRAPPER,
  INPUT_TYPE_MAP,
  mapTag,
  needsTextWrapper,
  hasOwn,
};