/** Helpers for reading URL query parameters safely. */

type ParamValue = string | string[] | null | undefined;

/** `?next=a&next=b` arrives as an array; take the first value. */
export function firstParam(value: ParamValue): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

/**
 * Where to send someone after they sign in. Only paths on this site are allowed ("/log",
 * "/garage/mel"), never "//evil.com" or "https://evil.com": otherwise a crafted link could
 * bounce people from our login page to a look-alike site (an "open redirect").
 */
export function safeNextPath(value: ParamValue, fallback = "/"): string {
  const path = firstParam(value);
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) {
    return fallback;
  }
  return path;
}
