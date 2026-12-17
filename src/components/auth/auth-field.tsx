import type { ComponentProps, ReactNode } from "react";
import { FieldError, Hint, Input, Label } from "@/components/ui/form";

/**
 * A labelled input with an optional hint and error message, wired up for screen readers: the
 * input names both in aria-describedby (so they're read out with it) and is marked aria-invalid
 * while there's an error (which also turns its outline red).
 */
export function AuthField({
  id,
  label,
  hint,
  errors,
  ...inputProps
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  errors?: string[];
} & Omit<ComponentProps<"input">, "id">) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = errors?.length ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {hint && <Hint id={hintId}>{hint}</Hint>}
      <FieldError id={errorId} errors={errors} />
    </div>
  );
}
