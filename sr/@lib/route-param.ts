/**
 * Reading the current route's parameter — one call for both routers.
 *
 *   web     src/pages/(resources)/docs/[topic].tsx  -> useParams()           (react-router)
 *   native  app/(resources)/docs/[topic].tsx        -> useLocalSearchParams() (expo-router)
 *
 * The two routers name this hook differently and neither ships the other's,
 * so the platform-scoped **brace form** carries a real `import` plus the one
 * function that uses it, per target. An `import` cannot be wrapped in a
 * callback (imports are hoisted, static declarations) — the brace body is
 * spliced in verbatim and only the half for the platform being generated
 * survives, so neither bundle ever sees the other router's import.
 *
 * Imported elsewhere through the `@/` wildcard alias: `@/lib/route-param`.
 */

useWeb {
  import { useParams } from "react-router-dom";

  /** The `:name` segment of the current web route, or null when absent. */
  export function useRouteParam(name: string): string | null {
    const params = useParams<Record<string, string | undefined>>();
    return params[name] ?? null;
  }
}

useApp {
  import { useLocalSearchParams } from "expo-router";

  /** The `[name]` segment of the current native route, or null when absent. */
  export function useRouteParam(name: string): string | null {
    const params = useLocalSearchParams<Record<string, string | string[]>>();
    const value = params[name];
    if (Array.isArray(value)) return value[0] ?? null;
    return value ?? null;
  }
}
