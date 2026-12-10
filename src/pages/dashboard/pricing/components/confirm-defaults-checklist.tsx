import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import type { ConfirmedDefaults } from "@/lib/axios/pricing-configurator-API";
import { DEFAULT_CONFIRMATION_ITEMS } from "./pricing-defaults";

type ConfirmDefaultsChecklistProps = {
  value: ConfirmedDefaults;
  onChange: (value: ConfirmedDefaults) => void;
  onConfirm: () => void;
  isSubmitting?: boolean;
  disabled?: boolean;
};

export function ConfirmDefaultsChecklist({
  value,
  onChange,
  onConfirm,
  isSubmitting,
  disabled,
}: ConfirmDefaultsChecklistProps) {
  const allConfirmed = DEFAULT_CONFIRMATION_ITEMS.every((item) => value[item.key]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Confirm pricing defaults
        </CardTitle>
        <CardDescription>
          Confirmation is an audited action. It records who accepted each default and keeps the
          date on the pricing configuration.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          {DEFAULT_CONFIRMATION_ITEMS.map((item) => {
            const checked = Boolean(value[item.key]);
            return (
              <label
                key={item.key}
                className="flex cursor-pointer items-start gap-3 rounded-md border p-3 hover:bg-muted/40"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={(e) =>
                    onChange({ ...value, [item.key]: e.target.checked })
                  }
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {item.label}
                    {checked && (
                      <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Confirmed
                      </Badge>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">{item.detail}</p>
                </div>
              </label>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <div className="text-xs text-muted-foreground">
            {value.confirmedAt
              ? `Last confirmed ${new Date(value.confirmedAt).toLocaleString()}`
              : "Not yet confirmed on the server."}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() =>
                onChange({
                  ...value,
                  ...Object.fromEntries(
                    DEFAULT_CONFIRMATION_ITEMS.map((item) => [item.key, true])
                  ),
                })
              }
            >
              Select all
            </Button>
            <Button
              size="sm"
              onClick={onConfirm}
              disabled={disabled || isSubmitting || !allConfirmed}
            >
              {isSubmitting ? "Recording..." : "Record confirmation"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default ConfirmDefaultsChecklist;
