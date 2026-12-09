export const USER_ROLES = ["passenger", "admin", "operator"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const DEFAULT_USER_ROLE: UserRole = "passenger";

export function isUserRole(role: unknown): role is UserRole {
  return typeof role === "string" && (USER_ROLES as readonly string[]).includes(role);
}

export function getUserRole(role: unknown): UserRole {
  return isUserRole(role) ? role : DEFAULT_USER_ROLE;
}

export function dashboardPathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin";
    case "operator":
      return "/dashboard/operator";
    case "passenger":
      return "/dashboard/passenger";
  }
}
