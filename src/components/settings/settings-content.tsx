import { Avatar } from "@/components/avatar";
import { SectionHeading } from "@/components/section-heading";
import { ProfileForm } from "@/components/settings/profile-form";
import { Hint, Input, Label } from "@/components/ui/form";
import { requireUser } from "@/lib/auth";
import { routes } from "@/lib/routes";
import { createSessionClient } from "@/lib/supabase/server";

/**
 * The signed-in part of /settings. It reads the login cookie, so the page renders it inside
 * <Suspense>. The profile is loaded with the session client (as the user, uncached): this page
 * must always show the latest saved values, and only ever to their owner.
 */
export async function SettingsContent() {
  // The proxy already sends signed-out visitors to /login; this is the check that counts.
  const user = await requireUser(routes.settings());

  const supabase = await createSessionClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("username, display_name, bio, location, avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load your profile: ${error.message}`);
  // A database trigger creates every profile at sign-up, so this means something is badly wrong.
  if (!profile) throw new Error("Couldn't find your profile.");

  const shownName = profile.display_name ?? profile.username;

  return (
    <div className="mt-10 space-y-14">
      <section aria-labelledby="settings-profile">
        <SectionHeading
          id="settings-profile"
          title="Profile"
          href={routes.garage(profile.username)}
          linkLabel="View your garage"
        />
        <div className="mb-8 flex items-center gap-4">
          <Avatar name={shownName} src={profile.avatar_url} size="lg" />
          <p className="text-sm text-ink-400">
            Your picture comes from Google if you signed in with it; otherwise we use your initials.
            Uploading your own isn&apos;t possible yet.
          </p>
        </div>
        {/* Keyed by account and username, so a different account (or a rename) starts fresh. */}
        <ProfileForm
          key={`${user.id}:${profile.username}`}
          initialValues={{
            displayName: profile.display_name ?? "",
            username: profile.username,
            bio: profile.bio ?? "",
            location: profile.location ?? "",
          }}
        />
      </section>

      <section aria-labelledby="settings-account">
        <SectionHeading id="settings-account" title="Account" />
        <Label htmlFor="account-email">Email</Label>
        <Input
          id="account-email"
          type="email"
          value={user.email ?? ""}
          placeholder="No email address on this account"
          readOnly
          aria-describedby="account-email-hint"
        />
        <Hint id="account-email-hint">
          You sign in with this, so it can&apos;t be changed here. It&apos;s never shown on your
          garage.
        </Hint>
      </section>
    </div>
  );
}

/** Placeholder while the signed-in part loads; the same for everyone, so it's prerendered. */
export function SettingsSkeleton() {
  return (
    <div className="mt-10">
      <p role="status" className="sr-only">
        Loading your settings…
      </p>
      <div aria-hidden="true" className="animate-pulse space-y-7">
        <div className="h-3 w-20 rounded bg-ink-800" />
        <div className="flex items-center gap-4">
          <div className="size-16 rounded-full bg-ink-800" />
          <div className="h-4 w-64 max-w-full rounded bg-ink-850" />
        </div>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-28 rounded bg-ink-800" />
            <div className="h-10 rounded-md bg-ink-850" />
          </div>
        ))}
        <div className="space-y-2">
          <div className="h-4 w-28 rounded bg-ink-800" />
          <div className="h-28 rounded-md bg-ink-850" />
        </div>
      </div>
    </div>
  );
}
