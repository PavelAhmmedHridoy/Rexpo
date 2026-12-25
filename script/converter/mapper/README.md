# script/converter/mapper — tag & attribute translation

The dedicated translation module: everything that turns **web/React patterns
into Expo/React Native equivalents** lives here and nowhere else. Authors
write standard HTML/React; this module decides what each element and
attribute becomes in the generated native template.

## Files

| File | Job |
| --- | --- |
| `tags.js` | The canonical `TAG_MAP` (HTML tag → RN component) plus the tables derived from it (`PRESSABLE_REPLACEMENTS`, `NEEDS_TEXT_WRAPPER`, `INPUT_TYPE_MAP`, `COMPONENT_PACKAGE`). Exposes `mapTag(name)` — the only lookup anyone should use — and `needsTextWrapper(rn)`. |
| `attributes.js` | The attribute rules: `ATTRIBUTE_MAP` generic renames, the per-element converters (`img`, `input`, `a`, `textarea`), the guarded `className → style` rule, and `mapAttributes(tag, rn, attrs)` — the one wrapper that applies them in order and never throws. |
| `index.js` | The single require path (`require("../mapper")`). |

The direction folders consume this module: `react-to-expo/jsx.js` calls
`mapTag` + `mapAttributes` during the JSX walk, and `react-to-expo/tags.js`
/ `react-to-expo/attrs.js` are now thin re-exports of these files, so every
older consumer (`directions.js`, `transform.js`, the direction's `index.js`)
keeps its require path.

## Tag mapping rules

| You write (web) | Native output | Notes |
| --- | --- | --- |
| `div`, `section`, `header`, `footer`, `nav`, `main`, `ul`, `table`, … | `View` | layout group |
| `span`, `p`, `h1…h6`, `li`, `label`, `code`, `strong`, … | `Text` | text group |
| `button` | `Pressable` | `TouchableOpacity` is the equivalent alternative; `View`/`Text` carrying `onClick` are also promoted to `Pressable` so a press handler actually fires |
| `img` | `Image` | `src` → `source={{ uri }}`, `alt` → `accessibilityLabel` |
| `input`, `textarea` | `TextInput` | `type="email"` → `keyboardType`, `textarea` gains `multiline` |
| `a` | `Link` | expo-router's `Link`; `target="_blank"` dropped (no native meaning) |
| `<StatsCard>` (uppercase) | untouched | a custom component is the author's own contract |
| `video`, `table`-unknown hosts, … | untouched + **warning** | status `unknown`: emitted as authored, reported once per file (`HTML tag(s) with no React Native mapping kept as-is`) so the build never dies on a tag the author can fix next minute |

`mapTag` returns `{ name, rn, status }` with `status: "mapped" | "custom" |
"unknown"` — the walker acts on the status, never on a bare `undefined`.
Lookups are `hasOwnProperty`-guarded, so a source tag named `constructor` or
`__proto__` can't resolve to an inherited object and corrupt output.

## Attribute mapping rules

`mapAttributes(tagName, rn, attrs)` applies, in order:

1. **Pressable promotion** — `View`/`Text` with `onClick` → `Pressable`
   (decided while `onClick` is still spelled that way).
2. **Generic renames** — `onClick` → `onPress` (word-boundary, `=`-anchored;
   the converter's global sweep still covers handlers written outside JSX).
3. **`className` → `style` (guarded)** — string classNames are **kept**:
   this framework's native template runs NativeWind, whose contract is
   `className="tailwind classes"` on RN components (platform macros even
   append to `className`, see `../macro/attrs.js`). Rewriting a class string
   would emit `style="flex-1"`, which React Native rejects at runtime.
   Only object values translate, where `style` is what React Native reads:

   ```jsx
   <div className={styles.box}>   →  <View style={styles.box}>
   <div className={{ flex: 1 }}>  →  <View style={{ flex: 1 }}>
   <div className="flex-1">      →  <View className="flex-1">   // NativeWind
   ```
4. **Per-element rules** — `img`: `src` → `source={{ uri }}`, `alt` →
   `accessibilityLabel`; `input`: `type` → RN keyboard props; `a`: drop
   `target="_blank"`; `textarea`: ensure `multiline`.

### Text content inside `Text`

React Native throws *"Text strings must be rendered within a `<Text>`
component"*, so text children of a component that can't hold bare strings
(`View`, `Pressable` — `NEEDS_TEXT_WRAPPER`) are wrapped in `<Text>` during
the walk. That rule lives here as the `NEEDS_TEXT_WRAPPER` table +
`needsTextWrapper()` helper; the walker (`../react-to-expo/jsx.js`) performs
the wrapping when flushing JSX text.

## Error handling contract

- **`mapAttributes` never throws.** Any unexpected failure is caught, logged
  as one `[mapper] attribute translation failed for <tag> — attributes kept
  as authored` line (stack only under `DEBUG`), and the attributes pass
  through unchanged: the build continues, the file is written exactly once,
  no partial or duplicate output.
- **Unknown tags never crash the build.** They're emitted verbatim and
  reported once per file through `converter/warn.js`.
- **Prototype-key hygiene.** Every table lookup (`TAG_MAP`,
  `INPUT_TYPE_MAP`, `ATTRIBUTE_MAP`) is `hasOwnProperty`-guarded.

## The reverse direction

`../expo-to-react/` (native primitives authored in `src/` deployed to the
web target) keeps its own tables — `DOM_OF`, `convertWebAttrs` — because
inverting a translation needs its own decisions (`Link href` → `to`,
`onChangeText` → `onChange`), not a generic reversal of this module.