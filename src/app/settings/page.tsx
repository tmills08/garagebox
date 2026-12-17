import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { SettingsContent, SettingsSkeleton } from "@/components/settings/settings-content";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false },
};

/**
 * /settings: edit your profile. Only for signed-in members (the proxy redirects everyone else to
 * /login, and SettingsContent checks again). The heading is static and prerendered; the part that
 * needs the login cookie streams in inside <Suspense>.
 */
export default function SettingsPage() {
  return (
    <Container narrow className="py-12 sm:py-16">
      <h1 className="font-display text-4xl font-semibold text-ink-50 sm:text-5xl">Settings</h1>
      <p className="mt-2 text-ink-300">How you show up on Garagebox.</p>
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </Container>
  );
}
