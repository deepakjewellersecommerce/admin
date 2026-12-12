import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  useCreateEmployee,
  useUpdateEmployee,
} from "@/lib/react-query/admin-rbac-query";
import type {
  Employee,
  LocationOption,
  Role,
} from "@/lib/axios/admin-rbac-API";

type EmployeeFormDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
  roles: Role[];
  locations: LocationOption[];
};

function flattenLocations(nodes: LocationOption[]): LocationOption[] {
  return nodes.flatMap((node) => [
    node,
    ...(node.children ? flattenLocations(node.children) : []),
  ]);
}

type FieldErrors = Partial<Record<"name" | "email" | "password", string>>;

/** Collects every field error at once so the user can fix them in one pass. */
function validateEmployee(input: {
  name: string;
  email: string;
  password: string;
  isEditing: boolean;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name.trim()) errors.name = "Name is required.";
  if (!input.email.trim()) errors.email = "Email is required.";
  if (!input.isEditing && input.password.trim().length < 8) {
    errors.password = "Temporary password must be at least 8 characters.";
  }
  return errors;
}

function employeeRoleId(employee: Employee | null): string {
  if (!employee?.role) return "";
  if (typeof employee.role === "string") return employee.role;
  return employee.role._id ?? "";
}

function employeeLocationIds(employee: Employee | null): string[] {
  return (employee?.workLocations ?? [])
    .map((location) =>
      typeof location === "string" ? location : location?._id
    )
    .filter((id): id is string => Boolean(id));
}

export function EmployeeFormDrawer({
  open,
  onOpenChange,
  employee,
  roles,
  locations,
}: EmployeeFormDrawerProps) {
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("");
  const [workLocationIds, setWorkLocationIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [forceTotp, setForceTotp] = useState(false);
  const [requirePasswordChange, setRequirePasswordChange] = useState(true);
  const [errors, setErrors] = useState<FieldErrors>({});

  const flatLocations = useMemo(
    () => flattenLocations(locations),
    [locations]
  );

  useEffect(() => {
    if (!open) return;
    setName(employee?.name ?? "");
    setEmail(employee?.email ?? "");
    setPassword("");
    setRoleId(employeeRoleId(employee));
    setWorkLocationIds(employeeLocationIds(employee));
    setIsActive(employee?.isActive !== false);
    setForceTotp(Boolean(employee?.totpEnabled));
    setRequirePasswordChange(true);
    setErrors({});
  }, [open, employee]);

  const isEditing = Boolean(employee?._id);
  const busy = createEmployee.isPending || updateEmployee.isPending;

  const toggleLocation = (id: string) => {
    setWorkLocationIds((previous) =>
      previous.includes(id)
        ? previous.filter((locationId) => locationId !== id)
        : [...previous, id]
    );
  };

  const handleSubmit = () => {
    const found = validateEmployee({ name, email, password, isEditing });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      name: name.trim(),
      email: email.trim(),
      role: roleId || null,
      workLocations: workLocationIds,
      isActive,
      forceTotp,
    };

    const onSuccess = () => onOpenChange(false);

    if (isEditing && employee?._id) {
      updateEmployee.mutate(
        { id: employee._id, payload },
        { onSuccess }
      );
    } else {
      createEmployee.mutate(
        {
          ...payload,
          password,
          requirePasswordChange,
        },
        { onSuccess }
      );
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{isEditing ? "Edit employee" : "New employee"}</SheetTitle>
          <SheetDescription>
            {isEditing
              ? "Update role, work locations, and account status."
              : "Create an account with a temporary password. The employee must change it on first login."}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="employee-name">Full name</Label>
            <Input
              id="employee-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Asha Verma"
            />
            {errors.name ? (
              <p className="text-sm text-red-700">{errors.name}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="employee-email">Email</Label>
            <Input
              id="employee-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="asha@dj.local"
            />
            {errors.email ? (
              <p className="text-sm text-red-700">{errors.email}</p>
            ) : null}
          </div>

          {!isEditing ? (
            <div className="space-y-2">
              <Label htmlFor="employee-password">Temporary password</Label>
              <Input
                id="employee-password"
                type="text"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
              />
              {errors.password ? (
                <p className="text-sm text-red-700">{errors.password}</p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={roleId} onValueChange={setRoleId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                {roles.map((role) => (
                  <SelectItem key={role._id} value={role._id}>
                    {role.name}
                    {role.requireTotp ? " · TOTP" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Work locations</Label>
            {flatLocations.length === 0 ? (
              <p className="rounded-md border p-3 text-xs text-muted-foreground">
                No locations returned by the API yet. The employee can still be
                created without locations.
              </p>
            ) : (
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2">
                {flatLocations.map((location) => (
                  <label
                    key={location._id}
                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-gray-900"
                      checked={workLocationIds.includes(location._id)}
                      onChange={() => toggleLocation(location._id)}
                    />
                    <span>{location.name}</span>
                    {location.code ? (
                      <span className="text-xs text-muted-foreground">
                        {location.code}
                      </span>
                    ) : null}
                    {location.metalScope ? (
                      <span className="ml-auto text-xs text-muted-foreground">
                        {location.metalScope}
                      </span>
                    ) : null}
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <Label htmlFor="employee-active">Account active</Label>
              <p className="text-xs text-muted-foreground">
                Disabled employees cannot sign in.
              </p>
            </div>
            <Switch
              id="employee-active"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <Label htmlFor="employee-totp">Force TOTP</Label>
              <p className="text-xs text-muted-foreground">
                Require an authenticator app even if the role does not.
              </p>
            </div>
            <Switch
              id="employee-totp"
              checked={forceTotp}
              onCheckedChange={setForceTotp}
            />
          </div>

          {!isEditing ? (
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <Label htmlFor="employee-change-password">
                  Require password change
                </Label>
                <p className="text-xs text-muted-foreground">
                  Force a new password at first login.
                </p>
              </div>
              <Switch
                id="employee-change-password"
                checked={requirePasswordChange}
                onCheckedChange={setRequirePasswordChange}
              />
            </div>
          ) : null}

        </div>

        <SheetFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isEditing ? "Save changes" : "Create employee"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export default EmployeeFormDrawer;
