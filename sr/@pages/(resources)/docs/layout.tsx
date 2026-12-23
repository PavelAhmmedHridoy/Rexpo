/**
 * Page layout for the `docs` section — `src/@pages/(resources)/docs/layout.tsx`.
 *
 * It stays in its folder: nothing is moved in order to be wrapped by it.
 *
 *   web     template/react/src/pages/(resources)/docs/layout.tsx
 *           imported by the generated main.tsx and wrapped around each page
 *           in this folder (/docs and /docs/:topic)
 *   native  template/expo/app/(resources)/docs/_layout.tsx
 *           expo-router's nested layout (the plain `layout.tsx` spelling is
 *           written as `_layout.tsx` on the way in — that is the file
 *           expo-router reads)
 *
 * The `(resources)` group never reaches the URL on either target.
 *
 * Native-authored: the section chrome is `View`/`Text`, the links are
 * expo-router `Link`s. On web those become `div`/`span` and react-router
 * `Link`s (its `href` is rewritten to `to`).
 */

import type { ReactNode } from "react";
import { Link } from "expo-router";
import { View, Text } from "react-native";
import { ui } from "@/lib/format";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <View className="flex w-full flex-col" classWeb="min-h-full" classApp="flex-1">
      {/* Section header — scoped to this folder only */}
      <View className="w-full border-b border-slate-800 bg-slate-950/80">
        <View className={`flex w-full flex-col ${ui.wrap} px-5 py-5`}>
          <Link href="/" className={ui.brandLink}>
            ← rexpo
          </Link>

          <Text className={ui.eyebrow}>Documentation</Text>
          <Text className={ui.heading}>What&apos;s new</Text>

          <View className="mt-3 flex flex-wrap flex-row gap-2">
            <Link href="/docs" className={ui.navLink}>
              Overview
            </Link>
            <Link href="/docs/routing" className={ui.navLink}>
              Routing
            </Link>
            <Link href="/docs/layouts" className={ui.navLink}>
              Layouts
            </Link>
            <Link href="/docs/alias" className={ui.navLink}>
              @/ alias
            </Link>
            <Link href="/docs/install" className={ui.navLink}>
              install
            </Link>
          </View>
        </View>
      </View>

      {/* The page itself, wrapped — this is what a page layout is for */}
      <View className={`flex w-full flex-col ${ui.wrap} px-5 py-8`}>{children}</View>
    </View>
  );
}
