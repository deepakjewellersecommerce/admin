import { useEffect, useState } from "react";
import { Loader2, Save, ShieldCheck, Timer, Gauge, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { TotpSettingsPanel } from "@/components/security/totp-settings";
import { useCan } from "@/hooks/use-can";
import {
  useSecuritySettings,
  useUpdateSecuritySettings,
} from "@/lib/react-query/admin-rbac-query";
import type { SecuritySettings } from "@/lib/axios/admin-rbac-API";

const DEFAULT_SETTINGS: SecuritySettings = {
  session: { idleMinutes: 15, absoluteHours: 12 },
  rateLimit: {
    perIpPerMinute: 30,
    perUserPerMinute: 120,
    authPer15Minutes: 5,
    enabled: true,
  },
  totp: { requireForAll: false, allowRecoveryCodes: true },
};

export default function SecuritySettingsPage() {
  const settingsQuery = useSecuritySettings();
  const updateSettings = useUpdateSecuritySettings();
  const { can } = useCan();
  const canEdit = can("settings.edit_security");

  const [form, setForm] = useState<SecuritySettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    if (settingsQuery.data) setForm(settingsQuery.data);
  }, [settingsQuery.data]);

  const setSession = (key: keyof SecuritySettings["session"], value: number) =>
    setForm((previous) => ({
      ...previous,
      session: { ...previous.session, [key]: value },
    }));

  const setRateLimit = (
    key: keyof SecuritySettings["rateLimit"],
    value: number | boolean
  ) =>
    setForm((previous) => ({
      ...previous,
      rateLimit: { ...previous.rateLimit, [key]: value },
    }));

  const setTotp = (
    key: keyof SecuritySettings["totp"],
    value: boolean
  ) =>
    setForm((previous) => ({
      ...previous,
      totp: { ...previous.totp, [key]: value },
    }));

  const save = () => updateSettings.mutate(form);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Security Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure session expiry, rate limits, and the default TOTP policy.
          Changes apply without a restart.
        </p>
      </div>

      {settingsQuery.isLoading ? (
        <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading security settings...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Timer className="h-5 w-5" />
                Session policy
              </CardTitle>
              <CardDescription>
                Idle timeout applies per request. Absolute timeout signs the
                employee out regardless of activity.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="idle-minutes">Idle timeout (minutes)</Label>
                <Input
                  id="idle-minutes"
                  type="number"
                  min={1}
                  value={form.session.idleMinutes}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setSession("idleMinutes", Number(event.target.value))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="absolute-hours">Absolute timeout (hours)</Label>
                <Input
                  id="absolute-hours"
                  type="number"
                  min={1}
                  value={form.session.absoluteHours}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setSession("absoluteHours", Number(event.target.value))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Gauge className="h-5 w-5" />
                    Rate limits
                  </CardTitle>
                  <CardDescription>
                    Per-IP protects the network; per-user protects one employee
                    from throttling colleagues.
                  </CardDescription>
                </div>
                <Switch
                  checked={form.rateLimit.enabled}
                  disabled={!canEdit}
                  onCheckedChange={(checked) =>
                    setRateLimit("enabled", checked)
                  }
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="rate-ip">Requests / minute / IP</Label>
                <Input
                  id="rate-ip"
                  type="number"
                  min={1}
                  value={form.rateLimit.perIpPerMinute}
                  disabled={!canEdit || !form.rateLimit.enabled}
                  onChange={(event) =>
                    setRateLimit("perIpPerMinute", Number(event.target.value))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rate-user">Requests / minute / employee</Label>
                <Input
                  id="rate-user"
                  type="number"
                  min={1}
                  value={form.rateLimit.perUserPerMinute}
                  disabled={!canEdit || !form.rateLimit.enabled}
                  onChange={(event) =>
                    setRateLimit("perUserPerMinute", Number(event.target.value))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rate-auth">Auth attempts / 15 minutes</Label>
                <Input
                  id="rate-auth"
                  type="number"
                  min={1}
                  value={form.rateLimit.authPer15Minutes}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setRateLimit("authPer15Minutes", Number(event.target.value))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-5 w-5" />
                TOTP policy
              </CardTitle>
              <CardDescription>
                Per-role TOTP remains the primary control. This default applies
                when a role does not explicitly opt in.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <Label htmlFor="totp-all">Require TOTP for all employees</Label>
                  <p className="text-xs text-muted-foreground">
                    Employees with TOTP already enabled keep their enrolment.
                  </p>
                </div>
                <Switch
                  id="totp-all"
                  checked={form.totp.requireForAll}
                  disabled={!canEdit}
                  onCheckedChange={(checked) => setTotp("requireForAll", checked)}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <Label htmlFor="totp-recovery">Allow recovery codes</Label>
                  <p className="text-xs text-muted-foreground">
                    One-time codes are shown after TOTP enrolment.
                  </p>
                </div>
                <Switch
                  id="totp-recovery"
                  checked={form.totp.allowRecoveryCodes}
                  disabled={!canEdit}
                  onCheckedChange={(checked) =>
                    setTotp("allowRecoveryCodes", checked)
                  }
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={save} disabled={!canEdit || updateSettings.isPending}>
          {updateSettings.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save security settings
        </Button>
      </div>

      <div className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ShieldCheck className="h-5 w-5" />
          My account
        </h2>
        <TotpSettingsPanel />
      </div>
    </div>
  );
}
