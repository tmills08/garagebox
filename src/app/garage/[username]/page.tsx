import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GarageSkeleton } from "@/components/garage/garage-skeleton";
import { GarageView } from "@/components/garage/garage-view";
import { Container } from "@/components/layout/container";
import { getLogsForUser } from "@/lib/data/ownerships";
import { getProfileByUsername } from "@/lib/data/profiles";
import { routes } from "@/lib/routes";

/**
 * A member's public garage: /garage/[username].
 *
 * There's no generateStaticParams (the database can be empty at build time), so `params` is
 * request-time data. The page doesn't await it at the top: it renders the page column and a
 * skeleton straight away, and <Garage> awaits `params` inside <Suspense>. The data it loads comes
 * from `'use cache'` functions tagged profile(userId), so most visits never touch the database.
 */
export async function generateMetadata({
  params,
}: PageProps<"/garage/[username]">): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) return { title: "Garage not found" };

  const title = `${profile.displayName}'s garage`;
  const description =
    profile.bio ?? `The cars ${profile.displayName} has owned, with their ratings and reviews.`;
  return {
    title,
    description,
    // /garage/Mel and /garage/mel show the same page; tell search engines which one is real.
    alternates: { canonical: routes.garage(profile.username) },
  };
}

export default function GaragePage({ params }: PageProps<"/garage/[username]">) {
  return (
    <Container className="py-10 sm:py-14">
      <Suspense fallback={<GarageSkeleton />}>
        <Garage params={params} />
      </Suspense>
    </Container>
  );
}

async function Garage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();

  const logs = await getLogsForUser(profile.id);
  return <GarageView profile={profile} logs={logs} />;
}
