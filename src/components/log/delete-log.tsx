"use client";

import { useActionState, useId, useLayoutEffect, useState } from "react";
import { deleteOwnership } from "@/app/log/actions";
import type { DeleteLogState } from "@/components/log/ownership-fields";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form";

const INITIAL_STATE: DeleteLogState = {};

/**
 * "Delete this log", with a second step ("Yes, delete it" / "Cancel") so one stray click can't
 * throw away a review. On success the action goes to your garage, so this only ever shows errors.
 */
export function DeleteLog({
  ownershipId,
  vehicleLabel,
}: {
  ownershipId: string;
  /** "2014 Mazda MX-5" */
  vehicleLabel: string;
}) {
  const headingId = useId();
  const [state, formAction, pending] = useActionState(deleteOwnership, INITIAL_STATE);
  const [confirming, setConfirming] = useState(false);
  // After "Cancel", the first button comes back and should get focus back, but not on page load.
  const [refocus, setRefocus] = useState(false);

  // Next.js keeps a page you leave alive but hidden, so you can come back to it as you left it.
  // A half-answered "are you sure?" shouldn't be waiting when you do.
  useLayoutEffect(() => {
    return () => setConfirming(false);
  }, []);

  return (
    <section aria-labelledby={headingId} className="mt-16">
      <SectionHeading id={headingId} title="Delete" />
      <p className="text-sm text-ink-300">
        This removes your rating, review and problem reports for the {vehicleLabel}, and its numbers
        drop out of the car&apos;s averages. There&apos;s no undo.
      </p>

      {confirming ? (
        <form action={formAction} className="mt-4 flex flex-wrap items-center gap-3">
          <input type="hidden" name="ownershipId" value={ownershipId} />
          <p className="w-full text-sm font-medium text-ink-100">Sure? It goes for good.</p>
          <Button type="submit" variant="danger" disabled={pending}>
            {pending ? "Deleting…" : "Yes, delete it"}
          </Button>
          {/* Focus lands on the safe choice, so pressing Enter twice doesn't delete anything. */}
          <Button
            variant="ghost"
            disabled={pending}
            autoFocus
            onClick={() => {
              setConfirming(false);
              setRefocus(true);
            }}
          >
            Cancel
          </Button>
        </form>
      ) : (
        <Button
          variant="danger"
          className="mt-4"
          autoFocus={refocus}
          onClick={() => setConfirming(true)}
        >
          Delete this log
        </Button>
      )}

      {state.message && (
        <div className="mt-4">
          <FormMessage>{state.message}</FormMessage>
        </div>
      )}
    </section>
  );
}
