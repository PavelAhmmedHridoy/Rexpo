/**
 * Navigation that works on both routers — `src/@lib/navigate.ts`.
 *
 * The two routers navigate differently: react-router hands out a
 * `useNavigate()` hook, expo-router exposes a module-level `router` singleton.
 * Neither ships the other's, so — exactly like `@/lib/route-param` — the
 * platform-scoped brace form carries one implementation per target and only
 * the half for the platform being generated survives.
 *
 * Used where a whole block is the tap target (the gallery cards): a router
 * `Link` wraps its children in a single `Text`, which flattens a multi-line
 * card, so those call `useNavigateTo()` from a `Pressable` instead.
 */

useWeb {
  import { useNavigate } from "react-router-dom";

  /** A `(href) => void` that pushes a client-side web route. */
  export function useNavigateTo() {
    const navigate = useNavigate();
    return (href: string) => navigate(href);
  }
}

useApp {
  import { router } from "expo-router";

  /** A `(href) => void` that pushes a native route. */
  export function useNavigateTo() {
    return (href: string) => router.push(href as never);
  }
}
