"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

/** Shown when something on a page throws (for example the database is unreachable). */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <Container className="py-24 text-center">
      <h1 className="font-display text-3xl text-ink-50">Something stalled</h1>
      <p className="mx-auto mt-3 max-w-md text-ink-300">
        We hit a problem loading this page. It&apos;s probably temporary, so try again.
      </p>
      {digest && <p className="mt-2 font-mono text-xs text-ink-500">Error reference: {digest}</p>}
      <Button className="mt-8" onClick={() => retry()}>
        Try again
      </Button>
    </Container>
  );
}
