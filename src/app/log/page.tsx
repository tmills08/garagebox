import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { LogForm } from "@/components/log/log-form";
import { LogFormSkeleton } from "@/components/log/log-form-skeleton";
import { EMPTY_OWNERSHIP_VALUES } from "@/components/log/ownership-fields";
import { requireUser } from "@/lib/auth";
import { getPickerMakes } from "@/lib/data/picker";
import { getProblemTags } from "@/lib/data/problem-tags";
import { getVehicleById } from "@/lib/data/vehicles";
import { routes } from "@/lib/routes";
import { createSessionClient } from "@/lib/supabase/server";
import { firstParam } from "@/lib/url";

export const metadata: Metadata = {
  title: "Log a car",
  robots: { index: false },
};

/**
 * /log: log a car you've owned. /log?vehicle=123 starts with that model-year already chosen
 * (the "Log this car" button on a car's page links here).
 *
 * Only for signed-in members: the proxy sends everyone else to /login, and NewLog checks again.
 * The heading is the same for everyone, so it's prerendered; the form needs the login cookie and
 * the query string, so it renders per request inside <Suspense>.
 */
export default function LogPage({ searchParams }: PageProps<"/log">) {
  return (
    <Container narrow className="py-12 sm:py-16">
      <h1 className="font-display text-4xl font-semibold text-ink-50 sm:text-5xl">Log a car</h1>
      <p className="mt-3 max-w-prose text-ink-300">
        One car you&apos;ve owned: when you had it, how far you drove it and how it treated you. The
        next owner will thank you for the honesty.
      </p>
      <Suspense fallback={<LogFormSkeleton />}>
        <NewLog searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

/** "123" → 123; anything that isn't a plain positive whole number → null. */
function parseModelYearId(value: string | undefined): number | null {
  return value && /^[1-9]\d{0,14}$/.test(value) ? Number(value) : null;
}

async function NewLog({ searchParams }: Pick<PageProps<"/log">, "searchParams">) {
  const params = await searchParams;
  const modelYearId = parseModelYearId(firstParam(params.vehicle));
  const user = await requireUser(routes.logNew(modelYearId ?? undefined));

  const supabase = await createSessionClient();
  const [vehicle, makes, problemTags, latest] = await Promise.all([
    // An id that isn't a car in the catalogue just means an empty picker.
    modelYearId === null ? null : getVehicleById(modelYearId),
    getPickerMakes(),
    getProblemTags(),
    // Your newest log, used in the form's key below.
    supabase
      .from("ownerships")
      .select("id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  // The year and month limits need today's date. Reading the clock is only allowed once Next.js
  // knows this part is rendered per request, which is what io() tells it.
  await io();
  const today = new Date().toISOString().slice(0, 10);

  // Next.js keeps pages you've left alive (hidden), form contents included. The key changes
  // once you've saved a log (your newest log is a different one), so coming back after saving
  // gives a blank form, while a half-written log survives a quick look at another page. It also
  // starts afresh for a different ?vehicle= or a different account.
  const formKey = [user.id, vehicle?.modelYearId ?? "any", latest.data?.id ?? "first"].join(":");

  return (
    <LogForm
      key={formKey}
      makes={makes}
      problemTags={problemTags}
      today={today}
      vehicle={vehicle}
      initialValues={{
        ...EMPTY_OWNERSHIP_VALUES,
        modelYearId: vehicle ? String(vehicle.modelYearId) : "",
      }}
      submitLabel="Save log"
    />
  );
}
