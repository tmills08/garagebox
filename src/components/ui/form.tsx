import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Shared form controls, so every form in the app looks and behaves the same. */

const CONTROL =
  "block w-full rounded-md bg-ink-900 px-3 text-ink-50 ring-1 ring-inset ring-ink-600 " +
  "placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-accent " +
  "aria-[invalid=true]:ring-danger disabled:opacity-60";

export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label className={cn("mb-1.5 block text-sm font-medium text-ink-200", className)} {...props} />
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(CONTROL, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(CONTROL, "py-2 leading-relaxed", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(CONTROL, "h-10 pr-8", className)} {...props} />;
}

/** Small grey helper text under a field. */
export function Hint({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("mt-1.5 text-xs text-ink-400", className)} {...props} />;
}

/** Red error text under a field. Pass the field's errors array (or nothing). */
export function FieldError({ id, errors }: { id?: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-danger" role="alert">
      {errors[0]}
    </p>
  );
}

/** A banner for messages about the whole form ("Wrong email or password"). */
export function FormMessage({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "info";
  children: ReactNode;
}) {
  if (!children) return null;
  const tones = {
    error: "bg-danger/10 text-danger ring-danger/30",
    success: "bg-success/10 text-success ring-success/30",
    info: "bg-ink-800 text-ink-200 ring-ink-600",
  };
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-md px-3 py-2 text-sm ring-1 ring-inset", tones[tone])}
    >
      {children}
    </div>
  );
}
