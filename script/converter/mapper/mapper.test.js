/**
 * mapper.test.js — the tag & attribute translation contract.
 *
 * Locks in the behaviour the README documents: tag statuses (mapped /
 * custom / unknown), every attribute rule, the never-throws guarantee, and
 * the full pipeline output through the wired JSX walk. Run with:
 *
 *   node --test script/converter/mapper/mapper.test.js
 */

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  mapTag,
  mapAttributes,
  needsTextWrapper,
  TAG_MAP,
  ATTRIBUTE_MAP,
} = require(".");
const { applyReactNativeTransform } = require("../react-to-expo");
const { setCurrentSource } = require("../warn");

test("mapTag: HTML tags translate, components pass through, hosts report unknown", () => {
  assert.deepEqual(mapTag("div"), { name: "div", rn: "View", status: "mapped" });
  assert.deepEqual(mapTag("span"), { name: "span", rn: "Text", status: "mapped" });
  assert.deepEqual(mapTag("p"), { name: "p", rn: "Text", status: "mapped" });
  assert.deepEqual(mapTag("button"), { name: "button", rn: "Pressable", status: "mapped" });
  assert.deepEqual(mapTag("img"), { name: "img", rn: "Image", status: "mapped" });
  assert.deepEqual(mapTag("input"), { name: "input", rn: "TextInput", status: "mapped" });

  assert.equal(mapTag("StatsCard").status, "custom");
  assert.equal(mapTag("video").status, "unknown");

  // Prototype-key hygiene: inherited names are "unknown", never a lookup hit.
  assert.equal(mapTag("constructor").status, "unknown");
  assert.equal(mapTag("__proto__").status, "unknown");
});

test("mapAttributes: generic renames, className guard, per-element rules", () => {
  // onClick -> onPress + Pressable promotion; className STRING kept (NativeWind).
  let r = mapAttributes("div", "View", ' onClick={() => go()} className="flex-1"');
  assert.equal(r.rn, "Pressable");
  assert.match(r.attrs, /onPress=\{\(\) => go\(\)\}/);
  assert.match(r.attrs, /className="flex-1"/);

  // className OBJECT -> style.
  r = mapAttributes("div", "View", " className={styles.box}");
  assert.match(r.attrs, /^ style=\{styles\.box\}$/);
  r = mapAttributes("div", "View", " className={{ flex: 1 }}");
  assert.match(r.attrs, /^ style=\{\{ flex: 1 \}\}$/);
  // className template/string expression stays (NativeWind consumes it).
  r = mapAttributes("div", "View", " className={`flex ${x}`}");
  assert.match(r.attrs, /className=\{`flex \$\{x\}`\}/);

  // img: src -> { uri }, alt -> accessibilityLabel.
  r = mapAttributes("img", "Image", ' src="a.png" alt="logo"');
  assert.match(r.attrs, /source=\{\{ uri: "a\.png" \}\}/);
  assert.match(r.attrs, /accessibilityLabel="logo"/);

  // input: type -> keyboardType; unknown/prototype-key types are stripped
  // without inherited-object garbage.
  r = mapAttributes("input", "TextInput", ' type="email"');
  assert.match(r.attrs, /keyboardType="email-address"/);
  assert.doesNotMatch(r.attrs, /\btype=/);
  assert.equal(mapAttributes("input", "TextInput", ' type="date"').attrs, "");
  assert.equal(mapAttributes("input", "TextInput", ' type="constructor"').attrs, "");

  // textarea gains multiline, never duplicated.
  assert.equal(mapAttributes("textarea", "TextInput", "").attrs, " multiline");
  assert.equal(mapAttributes("textarea", "TextInput", " multiline").attrs, " multiline");

  // a: target="_blank" dropped.
  assert.doesNotMatch(mapAttributes("a", "Link", ' href="/x" target="_blank"').attrs, /target=/);

  // Tables reachable for tooling/tests.
  assert.equal(TAG_MAP.div, "View");
  assert.equal(ATTRIBUTE_MAP.onClick, "onPress");
});

test("mapAttributes never throws — bad input warns and passes through", () => {
  const originalWarn = console.warn;
  let warned = false;
  console.warn = (msg) => {
    if (/\[mapper\] attribute translation failed/.test(msg)) warned = true;
  };

  let result;
  try {
    result = mapAttributes(null, null, null); // would throw without the guard
  } finally {
    console.warn = originalWarn;
  }

  assert.equal(warned, true, "failure must be reported as a [mapper] warning");
  assert.equal(result.attrs, null);
  assert.equal(result.rn, null);
});

test("needsTextWrapper: which components must wrap bare string children", () => {
  assert.equal(needsTextWrapper("View"), true);
  assert.equal(needsTextWrapper("Pressable"), true);
  assert.equal(needsTextWrapper("Text"), false);
  assert.equal(needsTextWrapper(null), false);
});

test("full pipeline: applyReactNativeTransform through the wired JSX walk", () => {
  const out = applyReactNativeTransform(
    "export const A = () => (\n" +
      '  <div className="flex-1" onClick={go}>\n' +
      "    <span>Hi</span>\n" +
      "    <button onClick={go}>Tap</button>\n" +
      '    <img src="a.png" alt="x" />\n' +
      '    <input type="email" />\n' +
      '    <StatsCard label="k" />\n' +
      "  </div>\n" +
      ");\n"
  );

  // div with a press handler promotes to Pressable; onClick becomes onPress.
  assert.match(out, /<Pressable className="flex-1" onPress=\{go\}>/);
  // span -> Text; text children of non-text hosts get wrapped in <Text>.
  assert.match(out, /<Text>Hi<\/Text>/);
  assert.match(out, /<Pressable onPress=\{go\}><Text>Tap<\/Text><\/Pressable>/);
  assert.match(out, /<Image source=\{\{ uri: "a\.png" \}\} accessibilityLabel="x" \/>/);
  assert.match(out, /<TextInput keyboardType="email-address"\/>/);
  assert.match(out, /<StatsCard label="k" \/>/);
  assert.match(out, /from "react-native"/);
  assert.doesNotMatch(out, /<div|<span|<button|onClick=/);
});

test("unknown tags warn once per file without failing the build", () => {
  setCurrentSource("mapper.test.tsx");

  const originalWarn = console.warn;
  let warned = false;
  console.warn = (msg) => {
    if (/no React Native mapping/.test(msg)) warned = true;
  };

  let out;
  try {
    out = applyReactNativeTransform("const x = <video controls>hi</video>;");
  } finally {
    console.warn = originalWarn;
    setCurrentSource(null);
  }

  assert.equal(warned, true, "unknown host tag must warn once per file");
  // Emitted verbatim — the build continues, nothing is dropped or duplicated.
  assert.match(out, /<video controls>hi<\/video>/);
});