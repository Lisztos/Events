// The visitor's default city lives in a cookie, so the server can send them
// straight to it from "/" without a flash of the city picker.

export const DEFAULT_CITY_COOKIE = "default_city";
export const DEFAULT_CITY_MAX_AGE = 60 * 60 * 24 * 400; // about 13 months, the browser maximum

/** A same-site path to return to after changing a preference, or null. */
export function safeBack(v: unknown): string | null {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && !v.includes("\\") ? v : null;
}
