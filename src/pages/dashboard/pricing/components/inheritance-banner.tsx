import { Link } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowUpRight, Info, Sparkles } from "lucide-react";
import type { PricingConfig } from "@/lib/axios/pricing-configurator-API";

type InheritanceBannerProps = {
  config: PricingConfig | null;
  scopeLabel?: string;
  canCustomize?: boolean;
  isCustomizing?: boolean;
  onCustomize?: () => void;
};

export function InheritanceBanner({
  config,
  scopeLabel,
  canCustomize,
  isCustomizing,
  onCustomize,
}: InheritanceBannerProps) {
  if (!config) return null;

  const parent = config.parent;
  const inherited = config.isInherited || Boolean(parent);

  if (!inherited) {
    return (
      <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900">
        <Sparkles className="h-4 w-4 text-emerald-700" />
        <AlertTitle className="flex items-center gap-2 text-emerald-800">
          Custom override
          <Badge variant="outline" className="border-emerald-300 text-emerald-700">
            {scopeLabel ?? config.scopeName ?? "This scope"}
          </Badge>
        </AlertTitle>
        <AlertDescription className="text-emerald-700">
          This scope has its own pricing configuration and does not follow the parent
          defaults.
        </AlertDescription>
      </Alert>
    );
  }

  const parentHref = parent?.scopeId
    ? `/dashboard/pricing/configurator?scopeType=${parent.scopeType}&scopeId=${parent.scopeId}`
    : undefined;

  return (
    <Alert className="border-blue-200 bg-blue-50 text-blue-900">
      <Info className="h-4 w-4 text-blue-700" />
      <AlertTitle className="text-blue-800">
        Inherited from {parent?.name ?? "the parent scope"}
      </AlertTitle>
      <AlertDescription className="flex flex-col gap-3 text-blue-700 sm:flex-row sm:items-center sm:justify-between">
        <span>
          Changes made to the parent will flow down to this scope until you create a
          custom override.
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {parentHref && (
            <Button variant="outline" size="sm" asChild>
              <Link to={parentHref}>
                View parent
                <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
          {canCustomize && onCustomize && (
            <Button size="sm" onClick={onCustomize} disabled={isCustomizing}>
              {isCustomizing ? "Customizing..." : "Customize for this scope"}
            </Button>
          )}
        </div>
      </AlertDescription>
    </Alert>
  );
}

export default InheritanceBanner;
