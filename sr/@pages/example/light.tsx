/**
 * Light demo — `src/@pages/example/light.tsx` → `/example/light`.
 *
 * A lamp you can switch on and off. Conditional styling is written once in
 * `className` (both targets understand it); the web-only glow lives in
 * `classWeb`, so native never receives a box-shadow it cannot draw.
 *
 * Native-authored (`View`/`Text`/`Pressable`); re-tagged to DOM on web.
 */

import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { classWeb } from "@rexpo/authoring/platform";
import { ui } from "@/lib/format";

export default function LightPage() {
  const [on, setOn] = useState(false);

  return (
    <View className="flex w-full flex-col">
      <Text className={ui.eyebrow}>/example/light</Text>
      <Text className={ui.display}>Light</Text>
      <Text className={ui.body}>
        Tap the lamp — the room, the bulb and the label all react to one piece
        of state, styled with classes both targets understand.
      </Text>

      {/* The room — className is dynamic (it depends on the state), so the
          platform-only part uses the macro's call form: the bare prop only
          merges into a plain string or a hole-free template literal. */}
      <View
        className={`mt-6 flex w-full flex-col items-center justify-center rounded-3xl border p-8 ${classWeb(
          "min-h-[260px] transition-colors duration-300"
        )} ${
          on
            ? "border-amber-300/40 bg-amber-50"
            : "border-slate-800 bg-slate-950"
        }`}
      >
        <Pressable
          onPress={() => setOn((value) => !value)}
          className="flex h-24 w-24 items-center justify-center rounded-full border"
          classWeb="transition-all duration-200"
          accessibilityLabel="Toggle the light"
        >
          {/* Conditional styling stays in className — a literal classWeb
              expression is not something the converter can resolve per
              platform, so the glow rides along in the shared classes. */}
          <View
            className={`h-14 w-14 rounded-full border ${
              on
                ? "border-amber-200 bg-amber-300 shadow-[0_0_60px_rgba(253,224,71,0.75)]"
                : "border-slate-700 bg-slate-800"
            }`}
          />
        </Pressable>

        <Text
          className={`mt-6 text-lg font-semibold ${
            on ? "text-amber-600" : "text-slate-500"
          }`}
        >
          {on ? "The light is on" : "The light is off"}
        </Text>
      </View>

      {/* Controls */}
      <View className="mt-5 flex w-full flex-col gap-3" classWeb="sm:flex-row">
        <Pressable
          onPress={() => setOn(true)}
          className={ui.primary}
          disabled={on}
        >
          <Text className={ui.primaryText}>Turn on</Text>
        </Pressable>

        <Pressable
          onPress={() => setOn(false)}
          className={ui.secondary}
          disabled={!on}
        >
          <Text className={ui.secondaryText}>Turn off</Text>
        </Pressable>
      </View>

      <Text className={`${ui.muted} mt-6`}>
        The glow is classWeb — native gets the colour change and no shadow it
        could not render.
      </Text>
    </View>
  );
}
