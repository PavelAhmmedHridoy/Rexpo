/**
 * Section layout for the demo gallery — `src/@pages/example/layout.tsx`.
 *
 * Stays in its folder: on web the generated entry wraps every `/example/*`
 * page in it, on native expo-router reads it as `app/example/_layout.tsx`.
 *
 * Native-authored: `View`/`Text` plus expo-router `Link`s, re-tagged to DOM on
 * the web target.
 */

import type { ReactNode } from "react";
import { Link } from "expo-router";
import { View, Text } from "react-native";
import { ui } from "@/lib/format";

const DEMOS = [
  { href: "/example", label: "Gallery" },
  { href: "/example/clock", label: "Clock" },
  { href: "/example/tree", label: "Tree" },
  { href: "/example/light", label: "Light" },
  { href: "/example/todo", label: "Todo" },
  { href: "/example/native", label: "Native" },
];

export default function ExampleLayout({ children }: { children: ReactNode }) {
  return (
    <View className="flex w-full flex-col" classWeb="min-h-full" classApp="flex-1">
      {/* Section header — scoped to this folder only */}
      <View className="w-full border-b border-slate-800 bg-slate-950">
        <View className={`flex w-full flex-col ${ui.wrap} px-5 py-5`}>
          <Link href="/" className={ui.brandLink}>
            ← rexpo
          </Link>

          <Text className={ui.eyebrow}>Examples</Text>
          <View className="mt-3 flex flex-row flex-wrap gap-2">
            {DEMOS.map((demo) => (
              <Link key={demo.href} href={demo.href} className={ui.navLink}>
                {demo.label}
              </Link>
            ))}
          </View>
        </View>
      </View>

      {/* The page itself, wrapped */}
      <View className={`flex w-full flex-col ${ui.wrap} px-5 py-8`}>{children}</View>
    </View>
  );
}
