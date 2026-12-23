/**
 * Tree demo — `src/@pages/example/tree.tsx` → `/example/tree`.
 *
 * An expandable file tree: one recursive component, per-node open state, and
 * indentation that works on both targets (a plain inline style — RN has no
 * margin utilities for arbitrary depths).
 *
 * Native-authored (`View`/`Text`/`Pressable`); re-tagged to DOM on web.
 */

import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { ui } from "@/lib/format";

type TreeNode = {
  name: string;
  kind: "folder" | "file";
  children?: TreeNode[];
};

const TREE: TreeNode[] = [
  {
    name: "src",
    kind: "folder",
    children: [
      {
        name: "@pages",
        kind: "folder",
        children: [
          { name: "example", kind: "folder", children: [
            { name: "clock.tsx", kind: "file" },
            { name: "tree.tsx", kind: "file" },
            { name: "light.tsx", kind: "file" },
            { name: "todo.tsx", kind: "file" },
            { name: "native.tsx", kind: "file" },
          ]},
          { name: "(resources)", kind: "folder", children: [
            { name: "docs", kind: "folder", children: [
              { name: "index.tsx", kind: "file" },
              { name: "[topic].tsx", kind: "file" },
            ]},
          ]},
        ],
      },
      { name: "@components", kind: "folder", children: [
        { name: "DocBits.tsx", kind: "file" },
        { name: "RexpoLogo.tsx", kind: "file" },
      ]},
      { name: "@lib", kind: "folder", children: [
        { name: "format.ts", kind: "file" },
        { name: "route-param.ts", kind: "file" },
        { name: "navigate.ts", kind: "file" },
      ]},
    ],
  },
];

function NodeRow({ node, depth }: { node: TreeNode; depth: number }) {
  const isFolder = node.kind === "folder";
  const [open, setOpen] = useState(depth < 1);

  return (
    <View className="flex w-full flex-col">
      <View
        className="flex w-full flex-row items-center gap-2 rounded-xl px-2 py-2"
        classWeb="transition-colors duration-150 hover:bg-slate-900"
        style={{ paddingLeft: depth * 16 + 8 }}
      >
        {isFolder ? (
          <Pressable
            onPress={() => setOpen((value) => !value)}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700 bg-slate-900"
            accessibilityLabel={open ? `Collapse ${node.name}` : `Expand ${node.name}`}
          >
            <Text className="text-xs text-cyan-300">{open ? "−" : "+"}</Text>
          </Pressable>
        ) : (
          <View className="flex h-6 w-6 items-center justify-center">
            <View className="h-1.5 w-1.5 rounded-full bg-slate-600" />
          </View>
        )}

        <Text
          className={
            isFolder
              ? "text-sm font-semibold text-white"
              : "text-sm text-slate-400"
          }
        >
          {node.name}
        </Text>
      </View>

      {isFolder && open
        ? (node.children ?? []).map((child) => (
            <NodeRow key={child.name} node={child} depth={depth + 1} />
          ))
        : null}
    </View>
  );
}

export default function TreePage() {
  return (
    <View className="flex w-full flex-col">
      <Text className={ui.eyebrow}>/example/tree</Text>
      <Text className={ui.display}>Tree</Text>
      <Text className={ui.body}>
        A recursive component with per-node state — expand the folders, watch
        the indentation hold on both targets.
      </Text>

      <View className="mt-6 w-full rounded-3xl border border-slate-800 bg-slate-950 p-3">
        {TREE.map((node) => (
          <NodeRow key={node.name} node={node} depth={0} />
        ))}
      </View>

      <Text className={`${ui.muted} mt-6`}>
        Recursion survives the converter untouched: NodeRow is a component, not
        an HTML tag, so nothing in this file is renamed for native.
      </Text>
    </View>
  );
}
