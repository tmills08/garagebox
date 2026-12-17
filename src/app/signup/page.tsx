import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthErrorNotice } from "@/components/auth/auth-error-notice";
import { AuthFormSkeleton, AuthShell, AuthSwitch } from "@/components/auth/auth-shell";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { SignupForm } from "@/components/auth/signup-form";
import { routes } from "@/lib/routes";
import { firstParam, safeNextPath } from "@/lib/url";

export const metadata: Metadata = { title: "Sign up" };

/**
 * /signup. Signed-in visitors never see it: src/proxy.ts sends them home first.
 *
 * Like /login, the heading is prerendered and the form (which reads ?next= and ?error=) renders
 * per request inside <Suspense>.
 */
export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <AuthShell
      title="Sign up"
      subtitle="Start your garage. Every car you've owned, honestly reviewed."
    >
      <Suspense fallback={<AuthFormSkeleton fields={4} />}>
        <SignupOptions searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function SignupOptions({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const params = await searchParams;
  // "" if missing or unsafe; the actions then use their own default.
  const next = safeNextPath(params.next, "");

  return (
    <SignupForm
      next={next}
      notice={<AuthErrorNotice code={firstParam(params.error)} />}
      // New accounts start at "log your first car", unless they were on their way somewhere.
      alternatives={<GoogleSignIn next={next || routes.logNew()} />}
      footer={
        <AuthSwitch prompt="Already have an account?" href={routes.login(next)} label="Log in" />
      }
    />
  );
}
