import { describe, expect, it } from "vitest";
import { ROLE_LABEL, ROLE_PERMISSIONS, can, canManageUser, isRole } from "@/lib/permissions";
import type { Permission, Role } from "@/lib/types";

const ROLES: Role[] = ["owner", "admin", "editor", "booker", "viewer"];
const ALL_PERMISSIONS: Permission[] = Array.from(new Set(ROLES.flatMap((r) => ROLE_PERMISSIONS[r])));

describe("role permissions", () => {
  it("gives every role the dashboard", () => {
    for (const role of ROLES) expect(can(role, "dashboard:read")).toBe(true);
  });

  it("lets only the owner manage users", () => {
    expect(can("owner", "users:write")).toBe(true);
    for (const role of ["admin", "editor", "booker", "viewer"] as Role[]) {
      expect(can(role, "users:write")).toBe(false);
    }
  });

  it("lets the owner do everything and gives admin everything except users:write", () => {
    for (const p of ALL_PERMISSIONS) expect(can("owner", p)).toBe(true);
    const adminMissing = ALL_PERMISSIONS.filter((p) => !can("admin", p));
    expect(adminMissing).toEqual(["users:write"]);
  });

  it("keeps editors out of bookings writes, settings writes and SEO writes", () => {
    expect(can("editor", "music:write")).toBe(true);
    expect(can("editor", "videos:write")).toBe(true);
    expect(can("editor", "bookings:read")).toBe(true);
    expect(can("editor", "bookings:write")).toBe(false);
    expect(can("editor", "settings:write")).toBe(false);
    expect(can("editor", "seo:write")).toBe(false);
    expect(can("editor", "users:read")).toBe(false);
  });

  it("limits bookers to the booking pipeline and read-only extras", () => {
    const booker = ROLE_PERMISSIONS.booker;
    expect(booker).toEqual(["dashboard:read", "bookings:read", "bookings:write", "media:read", "activity:read"]);
    expect(can("booker", "music:write")).toBe(false);
    expect(can("booker", "videos:read")).toBe(false);
    expect(can("booker", "bookings:write")).toBe(true);
  });

  it("makes viewers read-only", () => {
    const viewer = ROLE_PERMISSIONS.viewer;
    expect(viewer.some((p) => p.endsWith(":write"))).toBe(false);
    expect(can("viewer", "bookings:read")).toBe(true);
    expect(can("viewer", "bookings:write")).toBe(false);
    expect(can("viewer", "settings:write")).toBe(false);
  });

  it("rejects unknown roles and permissions", () => {
    expect(can("root" as Role, "dashboard:read")).toBe(false);
    expect(can("owner", "everything:write" as Permission)).toBe(false);
    expect(isRole("owner")).toBe(true);
    expect(isRole("superuser")).toBe(false);
  });

  it("labels every role and limits admin account management", () => {
    for (const role of ROLES) expect(ROLE_LABEL[role].length).toBeGreaterThan(2);
    expect(canManageUser("owner", "owner", "create")).toBe(true);
    expect(canManageUser("admin", "owner", "edit")).toBe(false);
    expect(canManageUser("admin", "editor", "edit")).toBe(true);
    expect(canManageUser("editor", "viewer", "edit")).toBe(false);
  });
});
