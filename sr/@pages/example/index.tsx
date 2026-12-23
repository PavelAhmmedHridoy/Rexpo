/**
 * The demo gallery — `src/@pages/example/index.tsx` → `/example`.
 *
 * Five small projects, one file each, exercising the parts of the pipeline
 * that are easiest to break: timers, conditional styling, a text input (the
 * `onChangeText` → `onChange` rewrite) and a recursive component.
 *
 * Native-authored: the cards are `Pressable` blocks (a router `Link` would
 * flatten their stacked lines on native), laid out one per row on a phone and
 * two-from-`sm:` on web via a `classWeb` flex row.
 */

import { Pressable, View, Text } from "react-native";
import { ui } from "@/lib/format";
import { useNavigateTo } from "@/lib/navigate";
import { DocCard, DocCode } from "@/components/DocBits";

const DEMOS = [
  {
    href: "/example/clock",
    title: "Clock",
    blurb: "Ticking time with a pause button — interval effect + press handler.",
  },
  {
    href: "/example/tree",
    title: "Tree",
    blurb: "An expandable file tree — one recursive component, per-node state.",
  },
  {
    href: "/example/light",
    title: "Light",
    blurb: "A lamp you can switch on and off — conditional styling on both targets.",
  },
  {
    href: "/example/todo",
    title: "Todo",
    blurb: "Add, complete and remove tasks — a controlled text input.",
  },
  {
    href: "/example/native",
    title: "Native-first",
    blurb: "Authored in React Native primitives — the expo → react direction, live.",
  },
];

export default function ExampleIndex() {
  const navigateTo = useNavigateTo();

  return (
    <View className="flex w-full flex-col">
      <Text className={ui.eyebrow}>/example</Text>
      <Text className={ui.display}>Demo projects</Text>
      <Text className={ui.body}>
        One folder, one file per demo — every route below is generated from
        these names, with this section&apos;s layout wrapped around them.
      </Text>

      <View className="mt-6 flex w-full flex-col gap-3" classWeb="sm:flex-row sm:flex-wrap">
        {DEMOS.map((demo) => (
          <Pressable
            key={demo.href}
            onPress={() => navigateTo(demo.href)}
            className="flex w-full flex-col gap-2 rounded-2xl border border-slate-800 bg-slate-950 p-5"
            classWeb="flex-1 transition-colors duration-150 hover:border-cyan-500/50"
          >
            <Text className="text-base font-semibold text-white">{demo.title}</Text>
            <Text className="text-sm text-slate-400">{demo.blurb}</Text>
            <Text className={ui.codeHot}>{demo.href}</Text>
          </Pressable>
        ))}
      </View>

      <View className="mt-8">
        <DocCard title="The folder behind these routes">
          <DocCode caption="src/@pages/example/">{`layout.tsx     wraps every page below
index.tsx      →  /example
clock.tsx      →  /example/clock
tree.tsx       →  /example/tree
light.tsx      →  /example/light
todo.tsx       →  /example/todo
native.tsx     →  /example/native`}</DocCode>
        </DocCard>
      </View>
    </View>
  );
}
