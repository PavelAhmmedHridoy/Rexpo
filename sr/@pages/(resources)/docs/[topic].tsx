/**
 * The dynamic topic page — `src/@pages/(resources)/docs/[topic].tsx`.
 *
 *   web     /docs/:topic      react-router,   useParams("topic")
 *   native  /docs/[topic]     expo-router,    useLocalSearchParams("topic")
 *
 * One file, every topic: the bracketed name is a route parameter on both
 * targets, read through `@/lib/route-param` — the platform-scoped hook that
 * picks the right router per bundle. The `(resources)` group and the `docs`
 * folder both stay out of the URL.
 *
 * Native-authored: `View`/`Text` and expo-router `Link`s; the converter
 * re-tags them to DOM on the web target.
 */

import { Link } from "expo-router";
import { View, Text } from "react-native";
import { ui } from "@/lib/format";
import { useRouteParam } from "@/lib/route-param";

type Topic = {
  title: string;
  intro: string;
  tree: string;
  notes: string[];
};

/** Every topic this dynamic file can render. */
const TOPICS: Record<string, Topic> = {
  routing: {
    title: "Dynamic folders & files",
    intro:
      "One authored tree, the same routes on both routers. Brackets are parameters, parentheses are groups, folders nest.",
    tree: `src/@pages/(resources)/docs/[topic].tsx
        │
        ├─ web     /docs/:topic        generated main.tsx
        └─ native  /docs/[topic]       expo-router`,
    notes: [
      "[id].tsx → /:id on web, [id] on native — the connector passes the brackets through untouched.",
      "[...slug].tsx → /* on web (react-router splat), [...slug] on native.",
      "(group)/ is stripped from the path by both routers; it only scopes files and layouts.",
      "index names its folder: blog/index.tsx → /blog, root index.tsx → /.",
      "Component names come from the whole path — blog/index.tsx is BlogIndexPage, so two index files cannot collide.",
    ],
  },
  layouts: {
    title: "Layouts wrap, they never move",
    intro:
      "The root shell wraps the app; a page layout wraps the folder it lives in. Neither file is relocated to be wrapped.",
    tree: `src/@layout.tsx                 the root shell
src/@pages/(resources)/docs/layout.tsx
        │
        ├─ web     …/pages/(resources)/docs/layout.tsx
        │          imported by main.tsx, wrapped around each page:
        │          <DocsLayout><TopicPage /></DocsLayout>
        └─ native  …/app/(resources)/docs/_layout.tsx
                   expo-router nested layout`,
    notes: [
      "One import per layout file, however many pages share it — layouts are deduped in the generated entry.",
      "The chain is outermost first: a layout at @pages/ wraps everything, a nested one wraps only its folder.",
      "Native renames the plain layout.tsx spelling to _layout.tsx on the way in; _layout.tsx round-trips through pull as-is.",
      "The root shell is different: on native it lives in components/root-layout.tsx because expo-router owns app/_layout.tsx.",
    ],
  },
  alias: {
    title: "The @/ wildcard alias",
    intro:
      "One mapping covers the whole source root, so a folder created tomorrow resolves with no configuration.",
    tree: `@/lib/format            →  src/lib/format      (web)
                             →  lib/format         (native)
@/components/Logo       →  src/components/Logo
                             →  components/Logo

configured once: tsconfig paths + vite resolve.alias
native: Metro reads the same tsconfig paths`,
    notes: [
      "The authoring root also probes ./src/@* first, so @/… resolves in the editor before the sync runs.",
      "Aliases are shielded from the dependency scanner — @/… can never land in package.json as a package.",
      "@root/* is the project's own root, @script/* and @rexpo/* reach the generator tree while authoring.",
    ],
  },
  install: {
    title: "rexpo install",
    intro:
      "Versions are checked against the SDKs you declare; the two targets never share an environment.",
    tree: `[rexpo] SDKs on file in package.json:
        react ^19.2.8 (web) · expo ~57.0.22 (native)
        react 19.2.3 (native)

rexpo install lucide-react          # auto-detects both targets
rexpo install expo-camera --expo    # native only
rexpo install zod@3.23.8            # pinned`,
    notes: [
      "expo / react / react-dom / react-native are resolved from the bundle — never from a latest tag.",
      "Anything else with no known version falls back to latest with a warning that names the declared SDKs.",
      "Each template installs with a fresh environment: target flags dropped, REXPO_TARGET set per template.",
      "A package forced onto the wrong platform is reported instead of being mixed in silently.",
    ],
  },
};

const SLUGS = Object.keys(TOPICS);

export default function TopicPage() {
  const topic = useRouteParam("topic");
  const entry = topic ? TOPICS[topic] : undefined;

  if (!entry) {
    return (
      <View className="flex w-full flex-col">
        <Text className={ui.eyebrow}>404</Text>
        <Text className={ui.display}>No topic here</Text>
        <Text className={ui.body}>
          <Text className={ui.codeHot}>{topic ?? "—"}</Text> is not one of the
          topics this dynamic file knows. The route resolved — the file
          <Text className={ui.codeHot}> [topic].tsx</Text> caught it — there is
          just no content under that name.
        </Text>

        <View className="mt-6 flex w-full flex-col gap-2">
          {SLUGS.map((slug) => (
            <Link key={slug} href={`/docs/${slug}`} className={ui.hoverRow}>
              <Text className={ui.title}>{TOPICS[slug].title}</Text>
              <Text className={ui.codeDim}> /docs/{slug}</Text>
            </Link>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View className="flex w-full flex-col">
      <Text className={ui.eyebrow}>/docs/{topic}</Text>
      <Text className={ui.display}>{entry.title}</Text>
      <Text className={ui.body}>{entry.intro}</Text>

      <View className="mt-6 w-full">
        <Text className={ui.label}>the file behind this route</Text>
        <Text className={ui.codeWell}>
          <Text className="text-xs leading-6 text-slate-300">{entry.tree}</Text>
        </Text>
      </View>

      <View className="mt-6 flex w-full flex-col gap-3">
        {entry.notes.map((note: string) => (
          <View
            key={note}
            className="flex w-full flex-row gap-3 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3"
          >
            <Text className="text-cyan-400">›</Text>
            <Text className="text-sm leading-6 text-slate-400">{note}</Text>
          </View>
        ))}
      </View>

      <View className="mt-8 flex flex-row flex-wrap gap-2">
        {SLUGS.filter((slug) => slug !== topic).map((slug) => (
          <Link key={slug} href={`/docs/${slug}`} className={ui.secondary}>
            <Text className={ui.secondaryText}>{TOPICS[slug].title}</Text>
          </Link>
        ))}
      </View>

      <Link href="/docs" className={`${ui.navLink} mt-6`}>
        ← All documentation
      </Link>
    </View>
  );
}
