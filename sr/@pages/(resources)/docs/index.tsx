/**
 * The documentation home — `src/@pages/(resources)/docs/index.tsx`.
 *
 *   web     /docs
 *   native  /docs            (the (resources) group never reaches the URL)
 *
 * The page is itself a live demo of what it documents: the `@/` wildcard
 * alias (the `@/lib/format` import resolves while authoring *and* in both
 * templates), a folder-scoped page layout (`layout.tsx` beside this file),
 * a route group (`(resources)/`), and links into the dynamic file
 * (`docs/[topic].tsx`) below.
 *
 * Native-authored (`View`/`Text`/`Link`); the converter re-tags it to DOM for
 * the web target, where each `Link` becomes a react-router anchor.
 */

import { Link } from "expo-router";
import { View, Text } from "react-native";
import { ui } from "@/lib/format";
import { RouteRow, DocCard, DocCode } from "@/components/DocBits";

export default function DocsIndex() {
  return (
    <View className="flex w-full flex-col">
      <Text className={ui.eyebrow}>rexpo · v1</Text>
      <Text className={ui.display}>Dynamic folders, dynamic files</Text>
      <Text className={ui.body}>
        Everything below is new in the generator. Each rule is applied to this
        very section: a group folder, a nested layout and a dynamic file that
        renders the topic you are reading.
      </Text>

      {/* ---------------------------------------------------------------- */}
      <DocCard
        title="1 · The @/ wildcard alias"
        lede="One alias covers the whole source root. New folders need no new mapping and no nested relative paths."
      >
        <DocCode caption="authored anywhere under src/">{`import { ui } from "@/lib/format";              // src/@lib/format
import { useRouteParam } from "@/lib/route-param";  // src/@lib/route-param
import Logo from "@/components/RexpoLogo";     // src/@components/…`}</DocCode>

        <RouteRow file="@/lib/format" web="src/lib/format" native="lib/format" />
        <RouteRow file="@/components/Logo" web="src/components/Logo" native="components/Logo" />
        <Text className={ui.muted}>
          Vite mirrors the same two entries in resolve.alias; Metro reads
          tsconfig paths directly. Aliases are shielded from the dependency
          scanner, so <Text className={ui.codeHot}>@/…</Text> can never be
          written into package.json as if it were a package.
        </Text>
      </DocCard>

      {/* ---------------------------------------------------------------- */}
      <DocCard
        title="2 · Dynamic files and folders"
        lede="Brackets are route parameters — never special characters to escape. Parentheses are organizational folders that never reach the URL."
      >
        <RouteRow file="docs/index.tsx" web="/docs" native="/docs" />
        <RouteRow file="docs/[topic].tsx" web="/docs/:topic" native="/docs/[topic]" />
        <RouteRow file="blog/[slug].tsx" web="/blog/:slug" native="/blog/[slug]" />
        <RouteRow file="blog/[...rest].tsx" web="/blog/*" native="/blog/[...rest]" />
        <RouteRow file="blog/index.tsx" web="/blog" native="/blog" />
        <RouteRow file="(resources)/docs/index.tsx" web="/docs" native="/docs" />
        <Text className={ui.muted}>
          Nested folders travel as-is: blog/archive/2024.tsx →
          /blog/archive/2024. The web routes are derived by
          connector/entry/sources.js; expo-router derives the identical routes
          natively from the same folders.
        </Text>
      </DocCard>

      {/* ---------------------------------------------------------------- */}
      <DocCard
        title="3 · Small project examples"
        lede="Three folder trees and the routes each one produces."
      >
        <DocCode caption="Blog — a marketing group plus a dynamic article route">{`src/@pages/
├── (marketing)/
│   ├── layout.tsx        banner + nav for the whole group
│   ├── landing.tsx       →  /landing
│   └── pricing.tsx       →  /pricing
└── blog/
    ├── _layout.tsx       article chrome
    ├── index.tsx         →  /blog
    ├── [slug].tsx        →  /blog/:slug   ·  native /blog/[slug]
    └── archive/
        └── 2024.tsx      →  /blog/archive/2024`}</DocCode>

        <DocCode caption="Store — one group, one dynamic id route">{`src/@pages/(shop)/
├── _layout.tsx           header + cart, wraps every page below
├── catalog.tsx           →  /catalog
├── cart.tsx              →  /cart
└── product/
    ├── index.tsx          →  /product
    └── [id].tsx           →  /product/:id  ·  native /product/[id]`}</DocCode>

        <DocCode caption="This section — group + layout + dynamic file (live)">{`src/@pages/(resources)/
├── docs/
│   ├── layout.tsx        ← you are inside it
│   ├── index.tsx         →  /docs
│   └── [topic].tsx       →  /docs/:topic  ·  native /docs/[topic]
└── changelog.tsx         →  /changelog    (group dropped)`}</DocCode>

        <View className="flex flex-row flex-wrap gap-2">
          <Link href="/docs/routing" className={ui.secondary}>
            <Text className={ui.secondaryText}>Try /docs/routing</Text>
          </Link>
          <Link href="/docs/layouts" className={ui.secondary}>
            <Text className={ui.secondaryText}>/docs/layouts</Text>
          </Link>
          <Link href="/docs/alias" className={ui.secondary}>
            <Text className={ui.secondaryText}>/docs/alias</Text>
          </Link>
          <Link href="/docs/install" className={ui.secondary}>
            <Text className={ui.secondaryText}>/docs/install</Text>
          </Link>
        </View>
      </DocCard>

      {/* ---------------------------------------------------------------- */}
      <DocCard
        title="4 · Layouts wrap, they never move"
        lede="The root shell and every page layout stay exactly where you wrote them."
      >
        <RouteRow file="src/@layout.tsx" web="…/src/@layout.tsx" native="components/root-layout.tsx" />
        <RouteRow file="docs/layout.tsx" web="…/docs/layout.tsx" native="…/docs/_layout.tsx" />
        <Text className={ui.muted}>
          On web the generated main.tsx imports each layout from its authored
          path and wraps the pages beneath it — one import per layout file,
          outermost first:{" "}
          {"element={<DocsLayout><TopicPage /></DocsLayout>}"}. On native
          expo-router picks up _layout.tsx from its own folder.
        </Text>
      </DocCard>

      {/* ---------------------------------------------------------------- */}
      <DocCard
        title="5 · Expo router root"
        lede="app/ or src/app/ — resolved, never assumed."
      >
        <Text className={ui.lede}>
          Every connector asks connector/expo-app-dir.js: an existing src/app is
          honoured, the root app/ wins when both exist (expo-router&apos;s own
          precedence), and no tool ever scaffolds a src/ folder the project does
          not already use.
        </Text>
        <RouteRow file="template/expo/app/**" web="—" native="primary root" />
        <RouteRow file="template/expo/src/app/**" web="—" native="used when app/ is absent" />
      </DocCard>

      {/* ---------------------------------------------------------------- */}
      <DocCard
        title="6 · rexpo install"
        lede="SDK versions first, targets isolated."
      >
        <Text className={ui.lede}>
          Before anything runs the declared SDKs are printed and used:
          expo / react / react-dom / react-native are pinned from package.json,
          never from a latest tag. Each template then installs in its own
          environment — target flags are dropped and REXPO_TARGET is set per
          template, so clearing node_modules resets the flags with it and a
          --react / --expo scope cannot leak packages across.
        </Text>
        <DocCode caption="what you see first">{`[rexpo] SDKs on file in package.json: react ^19.2.8 (web) · expo ~57.0.22 (native) …
[rexpo] detected 0 new dependencies, 0 unresolved.`}</DocCode>
        <Text className={ui.muted}>
          Self-check after any routing change: node
          script/tools/check-routes.js
        </Text>
      </DocCard>
    </View>
  );
}
