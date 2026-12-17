"use client";

import { useEffect } from "react";
import { buttonClasses } from "@/components/ui/button";

/**
 * Shown for a moment after a successful log in or sign-up, while the browser loads the next page.
 */
export function SignedIn({ title, redirectTo }: { title: string; redirectTo: string }) {
  useEffect(() => {
    // A full page load on purpose, not a client-side navigation: pages the router keeps in
    // memory were rendered for a signed-out visitor, so start again with the new session.
    // (No eslint-disable here, unlike user-dropdown.tsx: the no-location-assign rule only flags
    // fixed strings such as "/", and an unused disable comment would be a lint warning itself.)
    window.location.assign(redirectTo);
  }, [redirectTo]);

  return (
    <div role="status" className="space-y-5 text-center">
      <div>
        <p className="font-display text-2xl text-ink-50">{title}</p>
        <p className="mt-1 text-ink-300">Taking you there now…</p>
      </div>
      {/* For browsers without JavaScript, where the effect above never runs. A plain <a> rather
          than <Link>, so this is a full page load too. */}
      <a href={redirectTo} className={buttonClasses({ size: "lg", className: "w-full" })}>
        Continue
      </a>
    </div>
  );
}
