"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { logIn, type LogInState } from "@/app/auth/actions";
import { AuthField } from "@/components/auth/auth-field";
import { SignedIn } from "@/components/auth/signed-in";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form";

const INITIAL_STATE: LogInState = { status: "idle" };

/**
 * Email + password log in. The logIn Server Action checks the password and sets the session
 * cookie; this component shows any errors and, once it works, hands over to <SignedIn>.
 *
 * The slots are rendered on the server and only shown while the form is: after signing in,
 * the card shows just the "Welcome back" message.
 */
export function LoginForm({
  next,
  notice,
  alternatives,
  footer,
}: {
  /** Where to go after logging in ("" for the home page). The action checks it again. */
  next: string;
  /** A message from the URL (?error=…), shown until the first attempt. */
  notice?: ReactNode;
  /** "Continue with Google" and its divider. */
  alternatives?: ReactNode;
  /** The "New to Garagebox?" link. */
  footer?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(logIn, INITIAL_STATE);
  const formRef = useRef<HTMLFormElement>(null);

  // After a failed attempt, put the cursor where it's needed: the first field with an error, or
  // else the password (React has just reset the form, which empties it).
  useEffect(() => {
    if (state.status !== "error") return;
    const form = formRef.current;
    const field =
      form?.querySelector<HTMLInputElement>('[aria-invalid="true"]') ??
      form?.querySelector<HTMLInputElement>('input[type="password"]');
    field?.focus();
  }, [state]);

  if (state.status === "signed-in") {
    return <SignedIn title="Welcome back." redirectTo={state.redirectTo} />;
  }

  const failed = state.status === "error" ? state : null;

  return (
    <>
      {state.status === "idle" && notice}
      {alternatives}
      <form ref={formRef} action={formAction} className="space-y-5">
        <input type="hidden" name="next" value={next} />
        {failed?.message && <FormMessage>{failed.message}</FormMessage>}
        <AuthField
          id="login-email"
          name="email"
          type="email"
          label="Email"
          // "username" rather than "email": it tells password managers this is the account's
          // login name, so they fill in the email they saved when you signed up.
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={failed?.values.email}
          errors={failed?.fieldErrors?.email}
        />
        <AuthField
          id="login-password"
          name="password"
          type="password"
          label="Password"
          autoComplete="current-password"
          required
          errors={failed?.fieldErrors?.password}
        />
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </Button>
      </form>
      {footer}
    </>
  );
}
