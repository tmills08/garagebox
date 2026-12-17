import { signInWithGoogle } from "@/app/auth/actions";
import { GoogleSubmitButton } from "@/components/auth/google-submit-button";
import { isGoogleAuthEnabled } from "@/lib/auth-providers";

/**
 * "Continue with Google" plus an "or" divider, shown only when Google sign-in is switched on in
 * Supabase. A Server Component: the on/off check happens on the server (and is cached).
 *
 * `next` is where to go after signing in; it travels in a hidden field to the Server Action,
 * which checks it again.
 */
export async function GoogleSignIn({ next }: { next: string }) {
  if (!(await isGoogleAuthEnabled())) {
    // In development, say why the button is missing. In production, just leave it out.
    if (process.env.NODE_ENV !== "development") return null;
    return (
      <p className="mb-6 rounded-md border border-dashed border-ink-600 px-3 py-2 text-xs text-ink-400">
        Google sign-in is off. See README → Google sign-in.
      </p>
    );
  }

  return (
    <div className="mb-6">
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <GoogleSubmitButton />
      </form>
      <p className="mt-6 flex items-center gap-3 text-xs font-medium tracking-[0.18em] text-ink-500 uppercase">
        <span aria-hidden="true" className="h-px flex-1 bg-ink-700" />
        or use your email
        <span aria-hidden="true" className="h-px flex-1 bg-ink-700" />
      </p>
    </div>
  );
}
