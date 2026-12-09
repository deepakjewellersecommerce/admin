import { useState } from "react";
import { KeyRound } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { TotpSettingsDialog } from "@/components/security/totp-settings";
import { useCan } from "@/hooks/use-can";
import { useLogout } from "@/lib/react-query/auth-query";

const UserMenu = () => {
  const { mutate } = useLogout();
  const { me, role, isSuperAdmin } = useCan();
  const [securityOpen, setSecurityOpen] = useState(false);

  const displayName = me?.name || "Admin";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-50 transition-colors outline-none">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-gray-900 text-white text-sm">
              {initials || "A"}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium text-gray-700">{displayName}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="mr-5 w-64 rounded-md bg-white" align="end">
          <DropdownMenuLabel>
            <div className="space-y-1">
              <p className="text-sm font-medium">{displayName}</p>
              <p className="text-xs font-normal text-muted-foreground">
                {me?.email}
              </p>
              <Badge variant={isSuperAdmin ? "default" : "secondary"}>
                {isSuperAdmin ? "Super admin" : role?.name || "No role"}
              </Badge>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setSecurityOpen(true)}
            className="cursor-pointer"
          >
            <KeyRound className="mr-2 h-4 w-4" />
            Two-factor authentication
            <span className="ml-auto text-xs text-muted-foreground">
              {me?.totpEnabled ? "On" : "Off"}
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => mutate()}
            className="cursor-pointer font-medium text-red-500 hover:text-red-600"
          >
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <TotpSettingsDialog open={securityOpen} onOpenChange={setSecurityOpen} />
    </>
  );
};

export default UserMenu;
