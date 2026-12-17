import { FormMessage } from "@/components/ui/form";

/**
 * Explains an `?error=` that other steps put in the URL:
 *   - `link`: /auth/callback couldn't finish a Google or email-link sign-in;
 *   - `google`: the "Continue with Google" action couldn't start.
 * Anything else gets a general message.
 */
export function AuthErrorNotice({ code }: { code?: string }) {
  if (!code) return null;
  return (
    <div className="mb-6">
      <FormMessage>{messageFor(code)}</FormMessage>
    </div>
  );
}

function messageFor(code: string): string {
  switch (code) {
    case "link":
      return "That sign-in didn't go through: the link may have expired or already been used. If you've just confirmed your email, log in below.";
    case "google":
      return "We couldn't start Google sign-in. Try again, or use your email and password.";
    default:
      return "Something went wrong signing you in. Please try again.";
  }
}
