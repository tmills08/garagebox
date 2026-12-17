import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthErrorNotice } from "@/components/auth/auth-error-notice";
import { AuthFormSkeleton, AuthShell, AuthSwitch } from "@/components/auth/auth-shell";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { LoginForm } from "@/components/auth/login-form";
import { routes } from "@/lib/routes";
import { firstParam, safeNextPath } from "@/lib/url";

export const metadata: Metadata = { title: "Log in" };

/**
 * /login. Signed-in visitors never see it: src/proxy.ts sends them home first.
 *
 * The heading is the same for everyone, so it's prerendered. The form depends on the URL
 * (?next= says where to go afterwards, ?error= explains a failed Google or email-link sign-in),
 * so it renders per request inside <Suspense>.
 */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell title="Log in" subtitle="Welcome back. Pick up where you parked.">
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        <LoginOptions searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function LoginOptions({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  // "" if missing or unsafe; the actions then use their own default.
  const next = safeNextPath(params.next, "");

  return (
    <LoginForm
      next={next}
      notice={<AuthErrorNotice code={firstParam(params.error)} />}
      alternatives={<GoogleSignIn next={next} />}
      footer={
        <AuthSwitch
          prompt="New to Garagebox?"
          href={routes.signup(next)}
          label="Create an account"
        />
      }
    />
  );
}
