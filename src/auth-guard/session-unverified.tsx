import Logo from "@/components/common/logo";
import { Button } from "@/components/ui/button";

type SessionUnverifiedProps = {
  onRetry: () => void;
};

/**
 * Shown when /admin/me failed for a reason other than a rejected session
 * (429, 5xx, network). Does not redirect to login.
 */
export default function SessionUnverified({ onRetry }: SessionUnverifiedProps) {
  return (
    <section className="flex h-screen w-screen flex-col items-center justify-center">
      <Logo />
      <h4 className="mt-4">Could not verify your session.</h4>
      <p className="text-sm text-gray-500 mt-2">The server is unreachable or busy. Please try again.</p>
      <Button className="mt-4" onClick={onRetry}>Retry</Button>
    </section>
  );
}
