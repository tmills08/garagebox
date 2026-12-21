import { z } from "zod";

/**
 * Username rules, shared by sign-up and settings. The database enforces the same pattern
 * (profiles.username check constraint), so this is for friendly messages, not security.
 */
export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

/**
 * Names that would look official or clash with pages. The database refuses the same names
 * (public.is_reserved_username in the profiles migration): keep the two lists the same.
 */
const RESERVED = new Set([
  "admin",
  "api",
  "auth",
  "cars",
  "garage",
  "garagebox",
  "help",
  "log",
  "login",
  "logout",
  "search",
  "settings",
  "signup",
  "support",
]);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(USERNAME_PATTERN, "Use 3–20 characters: lowercase letters, numbers or underscores.")
  .refine((name) => !RESERVED.has(name), "That username is reserved. Try another.");
