/** Joins class names, skipping empty ones: cn("a", isOn && "b") → "a b" or "a". */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

/** A stable number 0-359 from a string, used to give each car and user their own colour. */
export function hueFromString(value: string): number {
  let hash = 5381;
  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) + hash + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 360;
}
