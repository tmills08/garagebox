// Unit tests for the "where to go after signing in" helper. Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { firstParam, safeNextPath } from "./url";

test("keeps paths on this site", () => {
  assert.equal(safeNextPath("/log"), "/log");
  assert.equal(safeNextPath("/garage/mel?tab=reviews#top"), "/garage/mel?tab=reviews#top");
  assert.equal(safeNextPath("/log/../settings"), "/settings");
});

test("falls back when there's nothing usable", () => {
  assert.equal(safeNextPath(undefined), "/");
  assert.equal(safeNextPath(""), "/");
  assert.equal(safeNextPath("log"), "/");
  assert.equal(safeNextPath(null, "/log"), "/log");
});

test("never leads to another site", () => {
  const tricks = [
    "https://evil.com",
    "javascript:alert(1)",
    "//evil.com",
    "///evil.com",
    "/\\evil.com", // browsers read "\" as "/"
    "/\t/evil.com", // ...and drop tabs and line breaks
    "/\n/evil.com",
    "/.//evil.com", // tidying "/./" leaves "//evil.com"
    "/..//evil.com",
    "/%2e//evil.com", // "%2e" is a "." too
    "/a/..//evil.com",
    "/./\\evil.com",
  ];
  for (const trick of tricks) {
    assert.equal(safeNextPath(trick), "/", `${JSON.stringify(trick)} should fall back`);
  }
});

test("firstParam takes the first of repeated query values", () => {
  assert.equal(firstParam(["/a", "/b"]), "/a");
  assert.equal(firstParam("/a"), "/a");
  assert.equal(firstParam(undefined), undefined);
});
