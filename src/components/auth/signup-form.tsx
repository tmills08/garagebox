"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { signUp, type SignUpState } from "@/app/auth/actions";
import { AuthField } from "@/components/auth/auth-field";
import { SignedIn } from "@/components/auth/signed-in";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form";
import { routes } from "@/lib/routes";

const INITIAL_STATE: SignUpState = { status: "idle" };

/**
 * The sign-up form. The signUp Server Action creates the account; depending on whether
 * Supabase wants the email confirmed first, this then shows <SignedIn> (and moves on) or a
 * "Check your inbox" panel.
 */
export function SignupForm({
  next,
  notice,
  alternatives,
  footer,
}: {
  /** Where to go once signed up ("" for "log your first car"). The action checks it again. */
  next: string;
  /** A message from the URL (?error=…), shown until the first attempt. */
  notice?: ReactNode;
  /** "Continue with Google" and its divider. */
  alternatives?: ReactNode;
  /** The "Already have an account?" link. */
  footer?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(signUp, INITIAL_STATE);
  const formRef = useRef<HTMLFormElement>(null);

  // After a failed attempt, put the cursor in the first field with an error, or else the
  // password (React has just reset the form, which empties it).
  useEffect(() => {
    if (state.status !== "error") return;
    const form = formRef.current;
    const field =
      form?.querySelector<HTMLInputElement>('[aria-invalid="true"]') ??
      form?.querySelector<HTMLInputElement>('input[type="password"]');
    field?.focus();
  }, [state]);

  if (state.status === "signed-in") {
    return <SignedIn title="Your garage is open." redirectTo={state.redirectTo} />;
  }
  if (state.status === "check-email") {
    return <CheckYourInbox email={state.email} next={next} />;
  }

  const failed = state.status === "error" ? state : null;
  const errors = failed?.fieldErrors;

  return (
    <>
      {state.status === "idle" && notice}
      {alternatives}
      <form ref={formRef} action={formAction} className="space-y-5">
        <input type="hidden" name="next" value={next} />
        {failed?.accountExists && (
          <FormMessage>
            That email already has a Garagebox account.{" "}
            <Link
              href={routes.login(next)}
              className="font-semibold underline underline-offset-2 hover:text-ink-50"
            >
              Log in instead
            </Link>
          </FormMessage>
        )}
        {failed?.message && <FormMessage>{failed.message}</FormMessage>}
        <AuthField
          id="signup-display-name"
          name="displayName"
          label={
            <>
              Display name <span className="font-normal text-ink-400">(optional)</span>
            </>
          }
          hint="Shown on your garage and reviews. Leave it blank to use your username."
          autoComplete="name"
          maxLength={50}
          placeholder="Mel Turner"
          defaultValue={failed?.values.displayName}
          errors={errors?.displayName}
        />
        <AuthField
          id="signup-username"
          name="username"
          label="Username"
          hint="3–20 lowercase letters, numbers or underscores. Your garage lives at /garage/username."
          // "nickname", not "username": browsers treat a "username" field as the login name and
          // would save it with the password, but you log in with your email.
          autoComplete="nickname"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          maxLength={20}
          placeholder="miata_mel"
          defaultValue={failed?.values.username}
          errors={errors?.username}
        />
        <AuthField
          id="signup-email"
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          placeholder="you@example.com"
          defaultValue={failed?.values.email}
          errors={errors?.email}
        />
        <AuthField
          id="signup-password"
          name="password"
          type="password"
          label="Password"
          hint="At least 8 characters."
          autoComplete="new-password"
          required
          minLength={8}
          errors={errors?.password}
        />
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Opening your garage…" : "Create account"}
        </Button>
      </form>
      {footer}
    </>
  );
}

/** Shown when Supabase wants the email address confirmed before signing anyone in. */
function CheckYourInbox({ email, next }: { email: string; next: string }) {
  return (
    <div role="status" className="space-y-3">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-10 text-accent">
        <rect
          x="3"
          y="5"
          width="18"
          height="14"
          rx="2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="m4 7 8 6 8-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
      <h2 className="font-display text-2xl text-ink-50">Check your inbox</h2>
      <p className="text-ink-300">
        We&apos;ve sent a link to{" "}
        <span className="font-medium break-all text-ink-100">{email}</span>. Click it to confirm
        your address and you&apos;re in.
      </p>
      <p className="text-sm text-ink-400">
        Nothing there yet? Give it a minute, and check your spam folder. Already confirmed?{" "}
        <Link
          href={routes.login(next)}
          className="font-semibold text-accent hover:text-accent-strong"
        >
          Log in
        </Link>
        .
      </p>
    </div>
  );
}
