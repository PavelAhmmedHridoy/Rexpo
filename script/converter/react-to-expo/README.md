# script/converter/react-to-expo

The **react → expo** direction: source authored in React (DOM elements, web
packages) generated onto the native target. Selected by `direction.js` when
`source.react` and the template is `expo`.

| File | Job |
| --- | --- |
| `transform.js` | The pipeline, in the one order that works: modules → authoring imports → tags → handlers → import injection. |
| `modules.js` | The **forward** module table: web specifiers → native equivalents (`framer-motion` → `moti`, with the built-in `react-dom` → `react-native`). The rewriting engine is shared (`../modules.js`). |
| `tags.js` | Thin re-export of [`../mapper/tags.js`](../mapper/README.md) — the translation tables (`TAG_MAP`, `PRESSABLE_REPLACEMENTS`, `NEEDS_TEXT_WRAPPER`, `INPUT_TYPE_MAP`, `RN_PACKAGE`, `COMPONENT_PACKAGE`) live single-sourced in the mapper; this stays the direction's require path so existing consumers are unchanged. |
| `attrs.js` | Thin re-export of [`../mapper/attributes.js`](../mapper/README.md) — the prop rewrites (`src` → `source={{ uri }}`, `type` → `keyboardType`, `target="_blank"` dropped, `multiline`, plus `onClick → onPress` and the guarded `className → style` rule) live in the mapper. |
| `jsx.js` | The forward JSX walk: drives translation through the mapper — `mapTag(name)` resolves each element (`mapped` / `custom` / `unknown`), `mapAttributes(tag, rn, attrs)` applies every prop rule and the Pressable promotion. One brace-, quote- and comment-aware pass; a stack pairs closing tags with the component their opening tag became; text children of `View`/`Pressable` get wrapped in `<Text>` (React Native throws otherwise); unknown nodes are tracked so props are not shredded into text runs; lowercase unmapped tags are reported once per file. |

The inverse direction — native primitives back to DOM for the web target —
lives in [`../expo-to-react/`](../expo-to-react/README.md). Everything
direction-neutral (the macro resolution, the import scanner, the alias
rewriter, the direction resolver, the run/CLI entry) stays in `../`.
