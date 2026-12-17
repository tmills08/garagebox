import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { DeleteLog } from "@/components/log/delete-log";
import { LogForm } from "@/components/log/log-form";
import { LogFormSkeleton } from "@/components/log/log-form-skeleton";
import { fromMonthDate } from "@/components/log/ownership-fields";
import { requireUser } from "@/lib/auth";
import { getPickerMakes } from "@/lib/data/picker";
import { getProblemTags } from "@/lib/data/problem-tags";
import { getVehicleById } from "@/lib/data/vehicles";
import { formatNumber, vehicleName } from "@/lib/format";
import { routes } from "@/lib/routes";
import { createSessionClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation/ownership";

export const metadata: Metadata = {
  title: "Edit your log",
  robots: { index: false },
};

/**
 * /log/[id]/edit: change or delete one of your own logs.
 *
 * Everything here depends on who is signed in, so all of it renders per request inside
 * <Suspense> (only the page column and the skeleton are prerendered). The log is loaded with the
 * session client, filtered to your own logs: someone else's log id is simply "not found".
 */
export default function EditLogPage({ params }: PageProps<"/log/[id]/edit">) {
  return (
    <Container narrow className="py-12 sm:py-16">
      <Suspense fallback={<LogFormSkeleton withHeading />}>
        <EditLog params={params} />
      </Suspense>
    </Container>
  );
}

async function EditLog({ params }: Pick<PageProps<"/log/[id]/edit">, "params">) {
  const { id } = await params;
  // Log ids are UUIDs; anything else can't be a log, so skip the database.
  if (!isUuid(id)) notFound();
  const user = await requireUser(routes.logEdit(id));

  // As the user (uncached): this page must show the latest saved values, and only to the owner.
  const supabase = await createSessionClient();
  const { data: log, error } = await supabase
    .from("ownerships")
    .select(
      "id, model_year_id, owned_from, owned_until, mileage_start, mileage_end, rating, review, updated_at, problems:ownership_problems ( tag:problem_tags ( slug ) )",
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load your log: ${error.message}`);
  if (!log) notFound();

  const [vehicle, makes, problemTags] = await Promise.all([
    getVehicleById(log.model_year_id),
    getPickerMakes(),
    getProblemTags(),
  ]);
  if (!vehicle) notFound();

  // The year and month limits need today's date; io() first, so reading the clock is allowed.
  await io();
  const today = new Date().toISOString().slice(0, 10);

  const from = fromMonthDate(log.owned_from);
  const until = fromMonthDate(log.owned_until);
  const name = vehicleName(vehicle);

  return (
    <>
      <h1 className="font-display text-4xl font-semibold text-ink-50 sm:text-5xl">
        Edit your {name}
      </h1>
      <p className="mt-3 max-w-prose text-ink-300">
        Memory jogged, or the gearbox finally gave up? Change whatever you like.
      </p>

      {/* Keyed by when the log was last saved, so after a save, coming back shows the new values
          rather than the form as it was left (Next.js keeps pages you leave alive). */}
      <LogForm
        key={`${user.id}:${log.id}:${log.updated_at}`}
        makes={makes}
        problemTags={problemTags}
        today={today}
        vehicle={vehicle}
        ownershipId={log.id}
        initialValues={{
          modelYearId: String(log.model_year_id),
          fromMonth: from.month,
          fromYear: from.year,
          untilMonth: until.month,
          untilYear: until.year,
          stillOwned: log.owned_until === null,
          mileageStart: log.mileage_start === null ? "" : formatNumber(log.mileage_start),
          mileageEnd: log.mileage_end === null ? "" : formatNumber(log.mileage_end),
          rating: String(Number(log.rating)),
          review: log.review ?? "",
          problems: log.problems.flatMap((problem) => (problem.tag ? [problem.tag.slug] : [])),
        }}
        submitLabel="Save changes"
        cancelHref={`${routes.vehicle(vehicle)}#log-${log.id}`}
      />

      <DeleteLog ownershipId={log.id} vehicleLabel={name} />
    </>
  );
}
