import { useState } from "react";
import { CheckCircle2, Copy, KeyRound, Loader2, QrCode, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCan } from "@/hooks/use-can";
import {
  useDisableTotp,
  useSetupTotp,
  useVerifyTotpSetup,
} from "@/lib/react-query/admin-rbac-query";
import type { TotpSetupResult } from "@/lib/axios/admin-rbac-API";
import { toast } from "sonner";

function isImageSource(value?: string) {
  if (!value) return false;
  return value.startsWith("data:image") || value.startsWith("http");
}

export function TotpSettingsPanel() {
  const { me } = useCan();
  const setup = useSetupTotp();
  const verify = useVerifyTotpSetup();
  const disable = useDisableTotp();

  const [setupResult, setSetupResult] = useState<TotpSetupResult | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [disableCode, setDisableCode] = useState("");

  const enabled = Boolean(me?.totpEnabled);

  const startSetup = () => {
    setRecoveryCodes([]);
    setup.mutate(undefined, {
      onSuccess: (data) => setSetupResult(data),
    });
  };

  const confirmSetup = () => {
    if (!code.trim()) return;
    verify.mutate(code.trim(), {
      onSuccess: (codes) => {
        setRecoveryCodes(codes);
        setSetupResult(null);
        setCode("");
      },
    });
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              Two-factor authentication
            </CardTitle>
            <CardDescription>
              Protect this account with an authenticator app. Recovery codes
              are shown once.
            </CardDescription>
          </div>
          <Badge variant={enabled ? "green" : "outline"}>
            {enabled ? "Enabled" : "Not enabled"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {recoveryCodes.length > 0 ? (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-green-800">
              <CheckCircle2 className="h-4 w-4" />
              Save these recovery codes now
            </div>
            <p className="mt-1 text-xs text-green-700">
              Each code works once. They will not be shown again.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-3">
              {recoveryCodes.map((recoveryCode) => (
                <span
                  key={recoveryCode}
                  className="rounded bg-white px-2 py-1 text-center"
                >
                  {recoveryCode}
                </span>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => copy(recoveryCodes.join("\n"))}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy all codes
            </Button>
          </div>
        ) : null}

        {!enabled && !setupResult ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              TOTP is currently off for this account.
            </p>
            <Button onClick={startSetup} disabled={setup.isPending}>
              {setup.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <QrCode className="mr-2 h-4 w-4" />
              )}
              Set up authenticator
            </Button>
          </div>
        ) : null}

        {setupResult ? (
          <div className="space-y-4 rounded-lg border p-4">
            <div className="flex flex-col gap-4 sm:flex-row">
              {isImageSource(setupResult.qrCodeDataUrl) ? (
                <img
                  src={setupResult.qrCodeDataUrl}
                  alt="TOTP QR code"
                  className="h-40 w-40 rounded border bg-white p-2"
                />
              ) : (
                <div className="flex h-40 w-40 items-center justify-center rounded border bg-gray-50 text-center text-xs text-muted-foreground">
                  QR unavailable — use the secret below
                </div>
              )}
              <div className="space-y-3 text-sm">
                <p className="font-medium">Scan with your authenticator app</p>
                {setupResult.otpauthUrl ? (
                  <p className="break-all text-xs text-muted-foreground">
                    {setupResult.otpauthUrl}
                  </p>
                ) : null}
                {setupResult.secret ? (
                  <div>
                    <Label className="text-xs">Manual secret</Label>
                    <div className="mt-1 flex items-center gap-2">
                      <code className="rounded bg-gray-100 px-2 py-1 text-xs">
                        {setupResult.secret}
                      </code>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => copy(setupResult.secret || "")}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="totp-confirm">Enter the 6-digit code</Label>
              <div className="flex gap-2">
                <Input
                  id="totp-confirm"
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\s/g, "").slice(0, 6))
                  }
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  maxLength={6}
                />
                <Button
                  onClick={confirmSetup}
                  disabled={verify.isPending || code.trim().length < 6}
                >
                  {verify.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="mr-2 h-4 w-4" />
                  )}
                  Confirm
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {enabled ? (
          <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <Label htmlFor="totp-disable" className="text-amber-900">
              Disable two-factor authentication
            </Label>
            <p className="text-xs text-amber-800">
              Enter a current authenticator or recovery code. Roles that require
              TOTP cannot disable it.
            </p>
            <div className="flex gap-2">
              <Input
                id="totp-disable"
                value={disableCode}
                onChange={(event) => setDisableCode(event.target.value)}
                placeholder="6-digit code or recovery code"
              />
              <Button
                variant="destructive"
                disabled={disable.isPending || !disableCode.trim()}
                onClick={() =>
                  disable.mutate(disableCode.trim(), {
                    onSuccess: () => setDisableCode(""),
                  })
                }
              >
                {disable.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Disable
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function TotpSettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Account security</DialogTitle>
          <DialogDescription>
            Manage the authenticator app used for two-factor login.
          </DialogDescription>
        </DialogHeader>
        <TotpSettingsPanel />
      </DialogContent>
    </Dialog>
  );
}

export default TotpSettingsPanel;
