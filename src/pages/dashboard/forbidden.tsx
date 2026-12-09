import { Link } from "react-router-dom";
import { ArrowLeft, Mail, ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCan } from "@/hooks/use-can";

type ForbiddenPageProps = {
  requiredPermission?: string;
  superAdminOnly?: boolean;
};

/**
 * 403 screen shown by route guards. Direct URL access to a page the role
 * cannot see lands here; the backend continues to refuse the data.
 */
export default function ForbiddenPage({
  requiredPermission,
  superAdminOnly = false,
}: ForbiddenPageProps) {
  const { landingPath } = useCan();

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
        <ShieldX className="h-8 w-8" />
      </div>
      <h1 className="mt-6 text-2xl font-semibold text-gray-900">
        You don&apos;t have access
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Your role does not allow this page. Ask a super admin to grant the
        required permission
        {requiredPermission ? (
          <>
            {" "}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700">
              {requiredPermission}
            </code>
          </>
        ) : null}
        .
        {superAdminOnly
          ? " This screen is restricted to super admins."
          : null}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button asChild variant="outline">
          <Link to={landingPath}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go to my dashboard
          </Link>
        </Button>
        <Button asChild variant="ghost">
          <a href="mailto:support@dj.local?subject=Admin%20access%20request">
            <Mail className="mr-2 h-4 w-4" />
            Contact admin
          </a>
        </Button>
      </div>
    </div>
  );
}
