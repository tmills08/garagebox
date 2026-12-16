"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { signOut } from "@/app/auth/actions";
import { Avatar } from "@/components/avatar";
import { routes } from "@/lib/routes";
import type { Viewer } from "@/lib/types";

const ITEM =
  "block w-full rounded-md px-3 py-2 text-left text-sm text-ink-200 hover:bg-ink-700 hover:text-ink-50";

/** The avatar button that opens "My garage / Settings / Sign out". */
export function UserDropdown({ viewer }: { viewer: Viewer }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // Close when clicking outside or pressing Escape.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full p-0.5 hover:bg-ink-800 md:pr-2"
      >
        <Avatar name={viewer.displayName} src={viewer.avatarUrl} size="sm" />
        <span className="hidden max-w-32 truncate text-sm font-medium text-ink-100 md:inline">
          {viewer.displayName}
        </span>
        <span className="sr-only">Account menu</span>
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="hidden size-3.5 text-ink-400 md:block"
        >
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 z-50 mt-2 w-56 rounded-lg bg-ink-850 p-1 shadow-2xl ring-1 shadow-black/50 ring-ink-700"
        >
          <p className="border-b border-ink-700 px-3 pt-1.5 pb-2.5 text-xs text-ink-400">
            Signed in as
            <span className="block truncate text-sm font-medium text-ink-100">
              @{viewer.username}
            </span>
          </p>
          <div className="pt-1">
            <Link href={routes.garage(viewer.username)} onClick={close} className={ITEM}>
              My garage
            </Link>
            <Link href={routes.logNew()} onClick={close} className={ITEM}>
              Log a car
            </Link>
            <Link href={routes.settings()} onClick={close} className={ITEM}>
              Settings
            </Link>
            <SignOutButton />
          </div>
        </div>
      )}
    </div>
  );
}

function SignOutButton() {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className={ITEM}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await signOut();
          // A full page load on purpose: the Next.js docs recommend it for logout, so no page the
          // router keeps in memory still shows the old account.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign("/");
        })
      }
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
