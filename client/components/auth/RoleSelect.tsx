"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEFAULT_USER_ROLE, USER_ROLES, type UserRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<UserRole, string> = {
  passenger: "Passenger",
  admin: "Admin",
  operator: "Operator",
};

export function RoleSelect({
  value = DEFAULT_USER_ROLE,
  onValueChange,
  disabled = false,
  name,
  id,
  className,
  ariaLabel,
}: {
  value?: UserRole;
  onValueChange?: (role: UserRole) => void;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <Select
      value={value}
      name={name}
      disabled={disabled}
      onValueChange={(nextValue) => {
        if (nextValue) {
          onValueChange?.(nextValue as UserRole);
        }
      }}
    >
      <SelectTrigger id={id} aria-label={ariaLabel} className={cn("w-full", className)}>
        <SelectValue placeholder="Select role" />
      </SelectTrigger>
      <SelectContent>
        {USER_ROLES.map((role) => (
          <SelectItem key={role} value={role}>
            {ROLE_LABELS[role]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
