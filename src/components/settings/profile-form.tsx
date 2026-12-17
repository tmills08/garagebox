"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  updateProfile,
  type ProfileFormState,
  type ProfileFormValues,
} from "@/app/settings/actions";
import { PROFILE_LIMITS } from "@/components/settings/profile-fields";
import { Button } from "@/components/ui/button";
import { FieldError, FormMessage, Hint, Input, Label, Textarea } from "@/components/ui/form";
import { cn } from "@/lib/cn";

const INITIAL_STATE: ProfileFormState = {};

/** Joins ids for aria-describedby, skipping the ones not on the page right now. */
function describedBy(...ids: (string | false | undefined)[]): string | undefined {
  return ids.filter(Boolean).join(" ") || undefined;
}

/**
 * The "edit your profile" form. It posts to the updateProfile Server Action; useActionState hands
 * back the action's result (errors, "Saved.", and the values to show in the fields).
 */
export function ProfileForm({ initialValues }: { initialValues: ProfileFormValues }) {
  const [state, formAction, pending] = useActionState(updateProfile, INITIAL_STATE);
  // Before the first save the fields show what's in the database; afterwards, what the action
  // sent back (React clears uncontrolled fields once an action finishes).
  const values = state.values ?? initialValues;
  const errors = state.errors ?? {};
  const formRef = useRef<HTMLFormElement>(null);

  // After a save that failed validation, put the cursor in the first field with an error, so
  // keyboard and screen reader users land right on the problem.
  useEffect(() => {
    if (!state.errors) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-7">
      <div>
        <Label htmlFor="displayName">Display name</Label>
        <Input
          id="displayName"
          name="displayName"
          defaultValue={values.displayName}
          maxLength={PROFILE_LIMITS.displayName}
          autoComplete="name"
          aria-invalid={errors.displayName ? true : undefined}
          aria-describedby={describedBy(
            "displayName-hint",
            errors.displayName?.length ? "displayName-error" : undefined,
          )}
        />
        <Hint id="displayName-hint">
          Shown on your garage and next to your reviews. Leave it blank to go by your username.
        </Hint>
        <FieldError id="displayName-error" errors={errors.displayName} />
      </div>

      <div>
        <Label htmlFor="username">Username</Label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-ink-500"
          >
            /garage/
          </span>
          <Input
            id="username"
            name="username"
            required
            defaultValue={values.username}
            maxLength={PROFILE_LIMITS.username}
            // "nickname", not "username": browsers treat a "username" field as the login name and
            // might fill in your email, but you log in with your email, not this.
            autoComplete="nickname"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            // Room for the "/garage/" prefix drawn over the left of the box.
            style={{ paddingLeft: "4.5rem" }}
            aria-invalid={errors.username ? true : undefined}
            aria-describedby={describedBy(
              "username-hint",
              errors.username?.length ? "username-error" : undefined,
            )}
          />
        </div>
        <Hint id="username-hint">
          3–20 lowercase letters, numbers or underscores. Changing it moves your garage to a new
          address, and links to the old one stop working.
        </Hint>
        <FieldError id="username-error" errors={errors.username} />
      </div>

      {/* Keyed by the saved bio so the counter starts again from the right length after a save. */}
      <BioField key={values.bio} defaultValue={values.bio} errors={errors.bio} />

      <div>
        <Label htmlFor="location">Location</Label>
        <Input
          id="location"
          name="location"
          defaultValue={values.location}
          maxLength={PROFILE_LIMITS.location}
          placeholder="Leeds, UK"
          aria-invalid={errors.location ? true : undefined}
          aria-describedby={describedBy(
            "location-hint",
            errors.location?.length ? "location-error" : undefined,
          )}
        />
        <Hint id="location-hint">Optional. A town or region is plenty.</Hint>
        <FieldError id="location-error" errors={errors.location} />
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-ink-800 pt-6">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
        {/* FormMessage is a live region (role="status" or "alert"), so the result is announced. */}
        {state.message && <FormMessage tone={state.tone ?? "info"}>{state.message}</FormMessage>}
      </div>
    </form>
  );
}

/** The bio box with a "120/300" counter. The counter is described to screen readers on focus. */
function BioField({ defaultValue, errors }: { defaultValue: string; errors?: string[] }) {
  const [length, setLength] = useState(defaultValue.length);
  const max = PROFILE_LIMITS.bio;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <Label htmlFor="bio">Bio</Label>
        <p
          id="bio-count"
          className={cn(
            "text-xs tabular-nums",
            length >= max ? "text-danger" : length >= max - 30 ? "text-accent" : "text-ink-500",
          )}
        >
          {length}/{max}
          <span className="sr-only"> characters</span>
        </p>
      </div>
      <Textarea
        id="bio"
        name="bio"
        rows={4}
        defaultValue={defaultValue}
        maxLength={max}
        placeholder="Three Hondas, one regrettable Alfa, and a soft spot for estates."
        onChange={(event) => setLength(event.target.value.length)}
        aria-invalid={errors ? true : undefined}
        aria-describedby={describedBy(
          "bio-hint",
          "bio-count",
          errors?.length ? "bio-error" : undefined,
        )}
      />
      <Hint id="bio-hint">A line or two about you and your cars.</Hint>
      <FieldError id="bio-error" errors={errors} />
    </div>
  );
}
