import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import "../admin.css";

export const metadata: Metadata = {
  title: { default: "HQ Control Room", template: "%s | Fatboy SSE HQ" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePermission("dashboard:read");
  return <AdminShell user={{ name: user.name, email: user.email, role: user.role }}>{children}</AdminShell>;
}
