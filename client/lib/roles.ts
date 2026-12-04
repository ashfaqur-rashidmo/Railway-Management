export const USER_ROLES = ["passenger", "admin", "operator"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const DEFAULT_USER_ROLE: UserRole = "passenger";
