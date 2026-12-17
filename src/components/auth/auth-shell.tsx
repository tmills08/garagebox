import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { LogoMark } from "@/components/logo";

/**
 * The frame for the log in and sign up pages: a centred card about 420px wide. On phones the
 * card's border and background fall away so the form gets the whole width.
 *
 * The title and subtitle don't depend on the URL, so they're part of the prerendered page; the
 * form goes in as `children` inside <Suspense> (it reads ?next= and ?error=).
 */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <Container className="py-10 sm:py-20">
      <div className="relative mx-auto w-full max-w-[420px] sm:rounded-2xl sm:bg-ink-900/60 sm:p-8 sm:shadow-2xl sm:ring-1 sm:shadow-black/40 sm:ring-ink-800">
        {/* A thin amber line along the top edge of the card. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-10 -top-px hidden h-px bg-linear-to-r from-transparent via-accent/60 to-transparent sm:block"
        />
        <LogoMark className="size-8 text-accent" />
        <h1 className="mt-5 font-display text-3xl leading-tight text-ink-50 sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-ink-300">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </Container>
  );
}

/** "New to Garagebox? Create an account" under the form. */
export function AuthSwitch({
  prompt,
  href,
  label,
}: {
  prompt: string;
  href: string;
  label: string;
}) {
  return (
    <p className="mt-8 border-t border-ink-800 pt-6 text-center text-sm text-ink-400">
      {prompt}{" "}
      <Link href={href} className="font-semibold text-accent hover:text-accent-strong">
        {label}
      </Link>
    </p>
  );
}

/** Placeholder while the form streams in. Grey bars roughly the size of the real fields. */
export function AuthFormSkeleton({ fields }: { fields: number }) {
  return (
    <>
      <p className="sr-only">Loading the form…</p>
      <div aria-hidden="true" className="animate-pulse space-y-5">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className="space-y-2">
            <div className="h-4 w-24 rounded bg-ink-800" />
            <div className="h-10 rounded-md bg-ink-800" />
          </div>
        ))}
        <div className="h-12 rounded-md bg-ink-800" />
      </div>
    </>
  );
}
