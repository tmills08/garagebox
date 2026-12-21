/** Helpers for reading URL query parameters safely. */

type ParamValue = string | string[] | null | undefined;

/** `?next=a&next=b` arrives as an array; take the first value. */
export function firstParam(value: ParamValue): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

/** A made-up origin to resolve paths against; only used to check where a path really leads. */
const THIS_SITE = "http://garagebox.invalid";

/**
 * Where to send someone after they sign in. Only paths on this site are allowed ("/log",
 * "/garage/mel"). Anything that would leave the site ("//evil.com", "https://evil.com") falls
 * back to `fallback`; otherwise a crafted link could bounce people from our login page to a
 * look-alike site (an "open redirect").
 *
 * The path is parsed the way a browser would parse it, because browsers quietly drop tabs and
 * line breaks from URLs and treat "\" like "/": "/\t/evil.com" looks like a path but a browser
 * reads it as "//evil.com". Checking the parsed result catches all of those tricks. The result
 * is safe to put straight into a redirect.
 */
export function safeNextPath(value: ParamValue, fallback = "/"): string {
  const path = firstParam(value);
  if (!path || !path.startsWith("/")) return fallback;

  let url: URL;
  try {
    url = new URL(path, THIS_SITE);
  } catch {
    return fallback;
  }
  if (url.origin !== THIS_SITE) return fallback;

  // Tidying the path can also *create* a leading "//": "/.//evil.com" becomes "//evil.com",
  // which a browser reads as another site. No real page here starts with two slashes.
  const result = url.pathname + url.search + url.hash;
  return result.startsWith("//") ? fallback : result;
}
