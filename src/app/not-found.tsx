import Link from "next/link";
import { Container } from "@/components/layout/container";
import { buttonClasses } from "@/components/ui/button";
import { routes } from "@/lib/routes";

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="font-display text-[clamp(5rem,20vw,10rem)] leading-none font-black text-outline">
        404
      </p>
      <h1 className="mt-4 font-display text-3xl text-ink-50">Wrong turn</h1>
      <p className="mx-auto mt-3 max-w-md text-ink-300">
        We couldn&apos;t find that page. The car or garage may not exist, or the link is mistyped.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href={routes.home()} className={buttonClasses()}>
          Go home
        </Link>
        <Link href={routes.browse()} className={buttonClasses({ variant: "secondary" })}>
          Browse cars
        </Link>
      </div>
    </Container>
  );
}
