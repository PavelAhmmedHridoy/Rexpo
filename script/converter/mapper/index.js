/**
 * converter/mapper/index.js — the translation module's public surface.
 *
 * One require path for the tag + attribute translation:
 *
 *   mapTag(name)                    element name -> RN component, with a
 *                                   status (mapped / custom / unknown)
 *   mapAttributes(tag, rn, attrs)   element attrs -> native attrs (and the
 *                                   component, when an attribute forces a
 *                                   swap) — never throws
 *   needsTextWrapper(rn)            true when the component's text children
 *                                   must be wrapped in <Text>
 *   TAG_MAP / ATTRIBUTE_MAP / ...   the underlying tables, exported for
 *                                   tooling and tests
 *
 * Consumed by `react-to-expo/jsx.js` (the JSX walk) during conversion.
 * The reverse direction (native primitives -> DOM) keeps its own tables in
 * `expo-to-react/`.
 */

const {
  RN_PACKAGE,
  COMPONENT_PACKAGE,
  TAG_MAP,
  PRESSABLE_REPLACEMENTS,
  NEEDS_TEXT_WRAPPER,
  INPUT_TYPE_MAP,
  mapTag,
  needsTextWrapper,
} = require("./tags");
const {
  ATTRIBUTE_MAP,
  mapAttributes,
  convertImageAttrs,
  convertInputAttrs,
  convertLinkAttrs,
  convertTextareaAttrs,
  convertClassNameAttrs,
} = require("./attributes");

module.exports = {
  // Tag side
  mapTag,
  needsTextWrapper,
  RN_PACKAGE,
  COMPONENT_PACKAGE,
  TAG_MAP,
  PRESSABLE_REPLACEMENTS,
  NEEDS_TEXT_WRAPPER,
  INPUT_TYPE_MAP,
  // Attribute side
  mapAttributes,
  ATTRIBUTE_MAP,
  convertImageAttrs,
  convertInputAttrs,
  convertLinkAttrs,
  convertTextareaAttrs,
  convertClassNameAttrs,
};