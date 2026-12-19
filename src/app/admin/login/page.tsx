import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/components/admin/LoginForm";
import "../admin.css";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/admin");

  return (
    <main className="login-screen">
      <section className="login-screen__identity" aria-label="Fatboy SSE HQ">
        <div className="login-screen__mark">Fatboy SSE · Official Headquarters</div>
        <h1 className="login-screen__title">
          Control
          <span>Room.</span>
        </h1>
        <div className="login-screen__foot">
          <span>Authorized team only</span>
          <span>All actions logged</span>
          <span>Roles: Owner / Admin / Editor / Booker / Viewer</span>
        </div>
      </section>
      <section className="login-screen__panel">
        <div className="login-card">
          <p className="login-card__kicker">HQ Staff Access</p>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "clamp(1.9rem, 3vw, 2.6rem)", lineHeight: 0.96, margin: "0 0 10px" }}>
            Sign in to manage the network.
          </h2>
          <p className="login-card__lede">
            Releases, videos, bookings, press, homepage features and site settings live here. Sessions expire after 8 hours.
          </p>
          <LoginForm />
          <p className="login-card__note">
            No public sign-up. Accounts are created by the owner inside Users &amp; roles. Repeated failed attempts are rate limited.
          </p>
          <Link href="/" className="admin-link login-card__back">← Back to the public site</Link>
        </div>
      </section>
    </main>
  );
}
