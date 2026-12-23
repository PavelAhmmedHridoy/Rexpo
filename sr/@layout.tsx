/**
 * The root shell — `src/@layout.tsx`.
 *
 * Authored once in native primitives: on native this is the app root, on web
 * the converter re-tags it (`View`/`ScrollView` → `div`) and the browser page
 * scrolls the same way. The platform differences ride on the class macros
 * (`classWeb`), so no `useWeb` / `useApp` split is needed here.
 *
 * On native the web target's `min-h-screen` is dropped and `flex-1` fills the
 * screen instead; on web the native scroll props are stripped before the
 * `<div>` is emitted (see converter/expo-to-react/attrs.js).
 */

import type { ReactNode } from "react";
import { View, ScrollView } from "react-native";

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <View
      className="flex-1 bg-[#050505]"
      classWeb="min-h-screen bg-[#050505] text-white"
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}
