import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A friendly box for "nothing here yet", with an optional button or link. */
export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-ink-600 px-6 py-10 text-center",
        className,
      )}
    >
      <p className="font-display text-xl text-ink-50">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-ink-300">{children}</div>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
