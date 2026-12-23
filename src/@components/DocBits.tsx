/**
 * Small presentational primitives shared by the documentation pages.
 *
 * Split out of the docs page so each file stays single-concern: `DocCard`
 * (section shell), `RouteRow` (file → web route → native route) and `DocCode`
 * (captioned code well). Authored in `src/@components`, deployed to both
 * targets by the components connector, imported through the `@/` alias.
 *
 * Authored in React Native primitives, like the rest of `src/`: on the native
 * target these are `View`/`Text` as written; on web the converter re-tags them
 * (`View` → `div`, `Text` → `span`). The parents are `flex` columns, so the
 * spans blockify and the vertical rhythm survives.
 */

import type { ReactNode } from "react";
import { View, Text } from "react-native";
import { ui } from "@/lib/format";

/** One rule row: authored file → web route → native route. */
export function RouteRow({
  file,
  web,
  native,
}: {
  file: string;
  web: string;
  native: string;
}) {
  return (
    <View
      className="flex w-full flex-col gap-1 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3"
      classWeb="sm:flex-row sm:items-center sm:justify-between sm:gap-4"
    >
      <Text className={ui.codeHot}>{file}</Text>
      <Text className={ui.codeOk}>{web}</Text>
      <Text className={ui.codeDim}>{native}</Text>
    </View>
  );
}

/** A section card: title, optional lede, children. */
export function DocCard({
  title,
  lede,
  children,
}: {
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  return (
    <View className={ui.panel}>
      <Text className={ui.subheading}>{title}</Text>
      {lede ? <Text className={ui.lede}>{lede}</Text> : null}
      <View className="mt-4 flex w-full flex-col gap-3">{children}</View>
    </View>
  );
}

/** A captioned code well that scrolls instead of overflowing. */
export function DocCode({ caption, children }: { caption: string; children: string }) {
  return (
    <View className="flex w-full flex-col">
      <Text className={ui.label}>{caption}</Text>
      <Text className={ui.codeWell}>
        <Text className="text-xs leading-6 text-slate-300">{children}</Text>
      </Text>
    </View>
  );
}
