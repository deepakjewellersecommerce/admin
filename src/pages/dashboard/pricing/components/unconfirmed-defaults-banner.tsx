import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ConfirmedDefaults } from "@/lib/axios/pricing-configurator-API";
import { getUnconfirmedDefaults } from "./pricing-defaults";

type UnconfirmedDefaultsBannerProps = {
  confirmedDefaults?: ConfirmedDefaults | null;
  onReview?: () => void;
};

export function UnconfirmedDefaultsBanner({
  confirmedDefaults,
  onReview,
}: UnconfirmedDefaultsBannerProps) {
  const unconfirmed = getUnconfirmedDefaults(confirmedDefaults);

  if (unconfirmed.length === 0) {
    return (
      <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900">
        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
        <AlertTitle className="text-emerald-800">All pricing defaults confirmed</AlertTitle>
        <AlertDescription className="text-emerald-700">
          Invoices generated from this scope will record
          <span className="mx-1 font-medium">pricingDefaultsConfirmed: true</span>.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert className="border-amber-300 bg-amber-50 text-amber-900">
      <AlertTriangle className="h-4 w-4 text-amber-600" />
      <AlertTitle className="flex flex-wrap items-center gap-2 text-amber-800">
        Unconfirmed defaults
        <Badge variant="outline" className="border-amber-400 text-amber-700">
          {unconfirmed.length} pending
        </Badge>
      </AlertTitle>
      <AlertDescription className="text-amber-800">
        <p className="mb-2">
          Saving is allowed in staging, but invoices generated from this scope will record
          <span className="mx-1 font-medium">pricingDefaultsConfirmed: false</span>. Confirm
          each default before going live.
        </p>
        <ul className="mb-3 list-disc space-y-1 pl-5">
          {unconfirmed.map((item) => (
            <li key={item.key}>
              <span className="font-medium">{item.label}:</span> {item.detail}
            </li>
          ))}
        </ul>
        {onReview && (
          <Button size="sm" variant="outline" onClick={onReview}>
            Review & confirm defaults
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

export default UnconfirmedDefaultsBanner;
