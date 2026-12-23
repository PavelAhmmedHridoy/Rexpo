/**
 * This file demonstrates that ANY @folder name works.
 * @custom is not in any registry - it works purely dynamically.
 *
 * This should sync to:
 *   React: template/react/src/custom/arbitrary-file.ts
 *   Expo:  template/expo/custom/arbitrary-file.ts
 */

export const CUSTOM_CONSTANT = "This works without any registry!";

export function customHelper() {
  return "Arbitrary @folder names work automatically!";
}
