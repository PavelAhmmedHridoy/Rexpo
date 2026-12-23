/**
 * This demonstrates nested @folders work at arbitrary depth.
 *
 * src/@foo/@bar/@baz/nested-file.ts
 *   → React: template/react/src/foo/bar/baz/nested-file.ts
 *   → Expo:  template/expo/foo/bar/baz/nested-file.ts
 *
 * Each @ is stripped, folder structure preserved.
 */

export function nestedHelper() {
  return "Nested @folders work at any depth!";
}
