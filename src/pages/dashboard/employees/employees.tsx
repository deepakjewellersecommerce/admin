import { useMemo, useState } from "react";
import {
  Copy,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldOff,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PermissionGate } from "@/components/common/permission-gate";
import {
  useEmployees,
  useLocations,
  useResetEmployeePassword,
  useResetEmployeeTotp,
  useRoles,
  useSetEmployeeStatus,
} from "@/lib/react-query/admin-rbac-query";
import { apiData, type Employee } from "@/lib/axios/admin-rbac-API";
import { EmployeeFormDrawer } from "./employee-form-drawer";

function roleLabel(employee: Employee) {
  if (!employee.role) return "No role";
  if (typeof employee.role === "string") return employee.role;
  return employee.role.name ?? "Role";
}

function locationLabel(employee: Employee) {
  const locations = employee.workLocations ?? [];
  if (locations.length === 0) return "—";
  return locations
    .map((location) =>
      typeof location === "string" ? location : location.name || location.code || location._id
    )
    .join(", ");
}

function formatDate(value?: string | null) {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Never";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EmployeesPage() {
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [issuedPassword, setIssuedPassword] = useState<string | null>(null);
  const [issuedEmployee, setIssuedEmployee] = useState<string>("");

  const filters = {
    role: roleFilter === "all" ? undefined : roleFilter,
    status: statusFilter === "all" ? undefined : statusFilter,
    search: search.trim() || undefined,
  };

  const employeesQuery = useEmployees(filters);
  const rolesQuery = useRoles();
  const locationsQuery = useLocations();
  const resetPassword = useResetEmployeePassword();
  const resetTotp = useResetEmployeeTotp();
  const setStatus = useSetEmployeeStatus();

  const roles = rolesQuery.data ?? [];
  const employees = useMemo(() => {
    const list = employeesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter((employee) =>
      [employee.name, employee.email, roleLabel(employee)]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [employeesQuery.data, search]);

  const openCreate = () => {
    setEditingEmployee(null);
    setDrawerOpen(true);
  };

  const openEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setDrawerOpen(true);
  };

  const handleResetPassword = (employee: Employee) => {
    resetPassword.mutate(employee._id, {
      onSuccess: (response) => {
        const data: any = apiData(response) ?? {};
        const password =
          data.tempPassword ?? data.temporaryPassword ?? data.password ?? null;
        setIssuedEmployee(employee.name);
        setIssuedPassword(
          password ?? "Password reset. Ask the employee to use the reset link."
        );
      },
    });
  };

  const handleResetTotp = (employee: Employee) => {
    if (!window.confirm(`Reset TOTP enrolment for ${employee.name}?`)) return;
    resetTotp.mutate(employee._id);
  };

  const handleToggleStatus = (employee: Employee) => {
    const enable = employee.isActive === false;
    if (
      !enable &&
      !window.confirm(`Disable ${employee.name}? They will be signed out.`)
    ) {
      return;
    }
    setStatus.mutate({ id: employee._id, enable });
  };

  const copyPassword = async () => {
    if (!issuedPassword) return;
    try {
      await navigator.clipboard.writeText(issuedPassword);
      toast.success("Copied");
    } catch {
      toast.error("Could not copy");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Employees</h1>
          <p className="text-sm text-muted-foreground">
            Manage roles, work locations, sign-in status, and authenticator
            enrolment.
          </p>
        </div>
        <PermissionGate perm="employees.create">
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            New employee
          </Button>
        </PermissionGate>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5" />
            Employees
          </CardTitle>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or email"
                className="h-9 w-56 pl-8"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role._id} value={role._id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="disabled">Disabled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {employeesQuery.isLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading employees...
            </div>
          ) : employeesQuery.isError ? (
            <p className="py-8 text-center text-sm text-red-600">
              Could not load employees.
            </p>
          ) : employees.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No employees match these filters.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Locations</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>TOTP</TableHead>
                  <TableHead>Last login</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((employee) => (
                  <TableRow key={employee._id}>
                    <TableCell>
                      <div className="font-medium">{employee.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {employee.email}
                      </div>
                    </TableCell>
                    <TableCell>{roleLabel(employee)}</TableCell>
                    <TableCell className="max-w-[220px] truncate text-xs">
                      {locationLabel(employee)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={employee.isActive === false ? "red" : "green"}
                      >
                        {employee.isActive === false ? "Disabled" : "Active"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={employee.totpEnabled ? "green" : "outline"}
                      >
                        {employee.totpEnabled ? "On" : "Off"}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">
                      {formatDate(employee.lastLoginAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-1">
                        <PermissionGate perm="employees.edit">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit employee"
                            onClick={() => openEdit(employee)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </PermissionGate>
                        <PermissionGate perm="employees.reset_password">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Reset password"
                            disabled={resetPassword.isPending}
                            onClick={() => handleResetPassword(employee)}
                          >
                            <KeyRound className="h-4 w-4" />
                          </Button>
                        </PermissionGate>
                        <PermissionGate perm="employees.reset_totp">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Reset TOTP"
                            disabled={
                              resetTotp.isPending || !employee.totpEnabled
                            }
                            onClick={() => handleResetTotp(employee)}
                          >
                            <ShieldOff className="h-4 w-4" />
                          </Button>
                        </PermissionGate>
                        <PermissionGate
                          perm={
                            employee.isActive === false
                              ? "employees.enable"
                              : "employees.disable"
                          }
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            title={
                              employee.isActive === false
                                ? "Enable employee"
                                : "Disable employee"
                            }
                            disabled={setStatus.isPending}
                            onClick={() => handleToggleStatus(employee)}
                          >
                            <ShieldCheck className="h-4 w-4" />
                          </Button>
                        </PermissionGate>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <EmployeeFormDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        employee={editingEmployee}
        roles={roles}
        locations={locationsQuery.data ?? []}
      />

      <Dialog
        open={Boolean(issuedPassword)}
        onOpenChange={(open) => {
          if (!open) setIssuedPassword(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Temporary password issued</DialogTitle>
            <DialogDescription>
              Share this with {issuedEmployee}. They should change it at first
              login. It will not be shown again.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border bg-gray-50 p-3 font-mono text-sm">
            {issuedPassword}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={copyPassword}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button onClick={() => setIssuedPassword(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
