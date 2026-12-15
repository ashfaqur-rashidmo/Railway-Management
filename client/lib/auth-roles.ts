import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultRoles,
  defaultStatements,
} from "better-auth/plugins/admin/access";

/**
 * Better Auth access control for the Admin plugin.
 * Shared by lib/auth.ts (server) and lib/auth-client.ts (client) so the
 * role names stay in sync: "passenger" | "operator" | "admin".
 *
 * Permission statements are the plugin defaults; passenger/operator get
 * no admin-panel permissions (their API access is enforced by our own
 * route guards), while admin keeps the full default set.
 */
export const ac = createAccessControl(defaultStatements);

export const authRoles = {
  passenger: defaultRoles.user,
  operator: defaultRoles.user,
  admin: defaultRoles.admin,
};
