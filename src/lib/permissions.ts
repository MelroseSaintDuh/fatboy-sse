import type { Permission, Role } from "./types";

/**
 * Role-based access control. Pure and unit-testable.
 * - owner: everything, including users and settings.
 * - admin: everything except creating/editing owner accounts.
 * - editor: content modules and media; can read bookings but not change them.
 * - booker: booking workflow only, plus read-only dashboard/activity.
 * - viewer: read-only across the admin.
 */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: [
    "dashboard:read","music:read","music:write","videos:read","videos:write","social:read","social:write",
    "announcements:read","announcements:write","events:read","events:write","bookings:read","bookings:write",
    "press:read","press:write","portfolio:read","portfolio:write","photography:read","photography:write",
    "media:read","media:write","seo:read","seo:write","settings:read","settings:write","users:read","users:write","activity:read",
  ],
  admin: [
    "dashboard:read","music:read","music:write","videos:read","videos:write","social:read","social:write",
    "announcements:read","announcements:write","events:read","events:write","bookings:read","bookings:write",
    "press:read","press:write","portfolio:read","portfolio:write","photography:read","photography:write",
    "media:read","media:write","seo:read","seo:write","settings:read","settings:write","users:read","activity:read",
  ],
  editor: [
    "dashboard:read","music:read","music:write","videos:read","videos:write","social:read","social:write",
    "announcements:read","announcements:write","events:read","events:write","bookings:read",
    "press:read","press:write","portfolio:read","portfolio:write","photography:read","photography:write",
    "media:read","media:write","seo:read","settings:read","activity:read",
  ],
  booker: ["dashboard:read","bookings:read","bookings:write","media:read","activity:read"],
  viewer: [
    "dashboard:read","music:read","videos:read","social:read","announcements:read","events:read","bookings:read",
    "press:read","portfolio:read","photography:read","media:read","seo:read","settings:read","users:read","activity:read",
  ],
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function isRole(value: string): value is Role {
  return value in ROLE_PERMISSIONS;
}

/** Owners cannot be modified by admins; only owners can manage owner accounts. */
export function canManageUser(actorRole: Role, targetRole: Role, action: "create" | "edit"): boolean {
  if (actorRole === "owner") return true;
  if (actorRole === "admin") return targetRole !== "owner" && action !== "create";
  return false;
}

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  booker: "Booking manager",
  viewer: "Viewer (read only)",
};
