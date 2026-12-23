/**
 * Todo demo — `src/@pages/example/todo.tsx` → `/example/todo`.
 *
 * A controlled text input plus add / complete / remove. Authored on the native
 * side (`TextInput` + `onChangeText`); the converter rewrites that to a DOM
 * `<input>` with `onChange` for the web target, so the handler accepts either
 * shape — RN hands over the text, the DOM an event.
 *
 * Rows are `View`s, not `<li>`s: `li` becomes a Text on native, and a Text may
 * not contain a pressable child.
 */
import { useState } from "react";
import { View, Text, Pressable, TextInput } from "react-native";
import { ui } from "@/lib/format";
type Task = { id: number; text: string; done: boolean };

const SEED: Task[] = [
  { id: 1, text: "Author in src/@pages", done: true },
  { id: 2, text: "Run rexpo sync", done: false },
  { id: 3, text: "Ship web + native", done: false },
];

export default function TodoPage() {
  const [tasks, setTasks] = useState<Task[]>(SEED);
  const [text, setText] = useState("");

  /** RN's `onChangeText` passes the text; the DOM's `onChange` passes an event. */
  const handleText = (next: string | { target: { value: string } }) =>
    setText(typeof next === "string" ? next : next.target.value);

  const add = () => {
    const value = text.trim();
    if (!value) return;
    setTasks((list) => [...list, { id: Date.now(), text: value, done: false }]);
    setText("");
  };

  const toggle = (id: number) =>
    setTasks((list) =>
      list.map((task) => (task.id === id ? { ...task, done: !task.done } : task))
    );

  const remove = (id: number) =>
    setTasks((list) => list.filter((task) => task.id !== id));

  const clearDone = () => setTasks((list) => list.filter((task) => !task.done));

  const remaining = tasks.filter((task) => !task.done).length;

  return (
    <View className="flex w-full flex-col">
      <Text className={ui.eyebrow}>/example/todo</Text>
      <Text className={ui.display}>Todo</Text>
      <Text className={ui.body}>
        Type a task and add it — on native this is a native text input with
        onChangeText, on web an input with onChange, from the same source line.
      </Text>

      {/* New task */}
      <View className="mt-6 flex w-full flex-col gap-3" classWeb="sm:flex-row">
        <TextInput
          value={text}
          onChangeText={handleText}
          placeholder="What needs doing?"
          className="w-full flex-1 rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white"
        />

        <Pressable onPress={add} className={ui.primary}>
          <Text className={ui.primaryText}>Add</Text>
        </Pressable>
      </View>

      {/* List */}
      <View className="mt-5 flex w-full flex-col gap-2">
        {tasks.length === 0 ? (
          <View className="rounded-2xl border border-dashed border-slate-800 px-4 py-6">
            <Text className="text-center text-sm text-slate-500">
              Nothing here — add the first task above.
            </Text>
          </View>
        ) : null}

        {tasks.map((task) => (
          <View
            key={task.id}
            className="flex w-full flex-row items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3"
          >
            <Pressable
              onPress={() => toggle(task.id)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-700"
              accessibilityLabel={task.done ? "Mark as not done" : "Mark as done"}
            >
              <Text className={task.done ? "text-emerald-300" : "text-slate-600"}>
                {task.done ? "✓" : ""}
              </Text>
            </Pressable>

            <Text
              className={`flex-1 text-sm ${
                task.done
                  ? "text-slate-500 line-through"
                  : "text-slate-200"
              }`}
            >
              {task.text}
            </Text>

            <Pressable
              onPress={() => remove(task.id)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-800"
              accessibilityLabel={`Remove ${task.text}`}
            >
              <Text className="text-xs text-rose-300">✕</Text>
            </Pressable>
          </View>
        ))}
      </View>

      {/* Footer */}
      <View className="mt-5 flex w-full flex-row items-center justify-between gap-3">
        <Text className={ui.muted}>
          {remaining} of {tasks.length} left
        </Text>

        <Pressable onPress={clearDone} className={ui.secondary}>
          <Text className={ui.secondaryText}>Clear done</Text>
        </Pressable>
      </View>
    </View>
  );
}
