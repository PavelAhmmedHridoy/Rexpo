/**
 * Native-first demo — `src/@pages/example/native.tsx` → `/example/native`.
 *
 * The gallery's "authored the expo way" page: top-level React Native imports,
 * all markup in native primitives, and expo-router's `Link` for navigation.
 * The web target is *derived* from it — the converter re-tags each component
 * (`View` → `div`, `Text` → `span`, `Pressable` → `button`, `ScrollView` →
 * `div`, `Image` → `img`) and inverts the props (`onPress` → `onClick`,
 * `source` → `src`, `accessibilityLabel` → `alt`, the router `Link`'s `href` →
 * `to`), so nothing here has to be written for the web by hand.
 */

import { useState } from "react";
import { Link } from "expo-router";
import { View, Text, Pressable, ScrollView, Image } from "react-native";
import { ui } from "@/lib/format";

export default function NativeExamplePage() {
  const [count, setCount] = useState(0);

  return (
    <ScrollView className="flex w-full flex-col" classApp="flex-1">
      <Text className={ui.eyebrow}>/example/native</Text>
      <Text className={ui.display}>Native-first</Text>
      <Text className={ui.body}>
        This page is authored with React Native primitives. On the native
        target it is copied as-is; on web every component is re-tagged to its
        DOM equivalent from the same source.
      </Text>

      <View className="mt-6 flex w-full flex-row flex-wrap items-center gap-3">
        <Pressable onPress={() => setCount((n) => n + 1)} className={ui.primary}>
          <Text className={ui.primaryText}>Tapped {count} times</Text>
        </Pressable>

        <Link href="/example" className={ui.secondary}>
          <Text className={ui.secondaryText}>Back to examples</Text>
        </Link>
      </View>

      <View className="mt-8 flex w-full flex-col gap-2 rounded-2xl border border-slate-800 bg-slate-950 p-5">
        <Text className={ui.label}>source / src</Text>
        <Image
          source={{ uri: "https://reactnative.dev/img/tiny_logo.png" }}
          accessibilityLabel="React Native logo"
          className="h-16 w-16"
        />
        <Text className={ui.muted}>
          On native this is an image with a {"{ uri }"} source; on web it is an
          {" "}
          {"<img>"} with a plain src and alt.
        </Text>
      </View>
    </ScrollView>
  );
}
