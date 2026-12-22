import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { ExamplesNote } from "@/components/example-label";
import { OwnerOnly } from "@/components/owner-only";
import { buttonClasses } from "@/components/ui/button";
import type { Profile } from "@/lib/data/profiles";
import { formatMonthYear } from "@/lib/format";
import { routes } from "@/lib/routes";

/**
 * The top of a garage: picture, name, @username, location, bio and join date. The "Edit profile"
 * button reads the login cookie, so it sits in its own <Suspense> and streams in for the owner
 * only; everything else is the same for every visitor.
 */
export function ProfileHeader({ profile }: { profile: Profile }) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
      <Avatar
        name={profile.displayName}
        src={profile.avatarUrl}
        size="xl"
        className="ring-4 ring-ink-800"
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Garage</p>
            <h1 className="mt-1.5 font-display text-4xl leading-tight font-semibold wrap-break-word text-ink-50 sm:text-5xl">
              {profile.displayName}
            </h1>
          </div>
          <Suspense fallback={null}>
            <OwnerOnly ownerId={profile.id}>
              <Link
                href={routes.settings()}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                Edit profile
              </Link>
            </OwnerOnly>
          </Suspense>
        </div>

        <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-400">
          <li className="font-medium text-ink-200">@{profile.username}</li>
          {profile.location && (
            <li className="flex items-center gap-1.5">
              <PinIcon />
              <span className="sr-only">Location: </span>
              {profile.location}
            </li>
          )}
          <li className="flex items-center gap-1.5">
            <CalendarIcon />
            Member since {formatMonthYear(profile.createdAt)}
          </li>
        </ul>

        {profile.bio && (
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed whitespace-pre-line text-ink-200">
            {profile.bio}
          </p>
        )}

        {profile.isDemo && (
          <ExamplesNote className="mt-5">
            <strong className="font-semibold text-ink-100">Demo account.</strong>{" "}
            {profile.displayName} is made up, and so are these cars and reviews. They&apos;re here
            to show how Garagebox works.
          </ExamplesNote>
        )}
      </div>
    </header>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 shrink-0">
      <path
        d="M8 14.5s4.5-4.2 4.5-8a4.5 4.5 0 0 0-9 0c0 3.8 4.5 8 4.5 8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="6.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 shrink-0">
      <rect
        x="2.5"
        y="3.5"
        width="11"
        height="10"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M2.5 6.75h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
