/**
 * Example API service - demonstrates that @services is a dynamic @folder
 * that works exactly like @components, @lib, @hooks, etc.
 *
 * This file should sync to:
 *   React: template/react/src/services/api.ts
 *   Expo:  template/expo/services/api.ts
 */

export function fetchUsers() {
  return fetch("/api/users").then((r) => r.json());
}

export function fetchUser(id: string) {
  return fetch(`/api/users/${id}`).then((r) => r.json());
}

// Platform-specific example using macros
import { useWeb, useApp } from "script/authoring/platform";

export function logNavigation(event: string) {
  useWeb(() => {
    console.log(`[web] Navigation: ${event}`);
  });

  useApp(() => {
    // Native logging
    console.log(`[native] Navigation: ${event}`);
  });
}
