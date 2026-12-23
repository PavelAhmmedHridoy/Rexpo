/**
 * Clock demo — `src/@pages/example/clock.tsx` → `/example/clock`.
 *
 * A ticking clock with a pause button: interval effect, cleanup on unmount,
 * and a press handler — the three things every platform gets differently.
 *
 * Native-authored (`View`/`Text`/`Pressable`); re-tagged to DOM on web.
 */

import { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { ui } from "@/lib/format";

export default function ClockPage() {
  const [now, setNow] = useState(() => new Date());
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    // Plain `setInterval` — a `ReturnType<typeof setInterval>` annotation in
    // runtime code looks like a tag to the converter's walker.
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [running]);

  const time = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const date = now.toLocaleDateString([], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <View className="flex w-full flex-col items-center py-4">
      <Text className={ui.eyebrow}>/example/clock</Text>

      <Text
        className="mt-6 text-5xl font-bold text-white"
        classWeb="font-mono tracking-tight sm:text-7xl"
      >
        {time}
      </Text>

      <Text className="mt-3 text-center text-sm text-slate-400">{date}</Text>

      <Text
        className={`mt-4 rounded-full px-3 py-1 text-xs font-semibold ${
          running ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
        }`}
      >
        {running ? "ticking" : "paused"}
      </Text>

      <View className="mt-6 flex w-full flex-col gap-3" classWeb="sm:w-auto sm:flex-row">
        <Pressable onPress={() => setRunning((value) => !value)} className={ui.primary}>
          <Text className={ui.primaryText}>{running ? "Pause" : "Resume"}</Text>
        </Pressable>

        <Pressable onPress={() => setNow(new Date())} className={ui.secondary}>
          <Text className={ui.secondaryText}>Reset</Text>
        </Pressable>
      </View>

      <Text className={`${ui.muted} mt-6 text-center`}>
        setInterval + cleanup — the same source drives both targets.
      </Text>
    </View>
  );
}
