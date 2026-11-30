import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { navFor } from "@/components/nav";
import { MainNav } from "@/components/main-nav";
import { getCurrentUser } from "@/server/auth/session";
import { NotificationBell } from "@/components/notification-bell";
import { BrandLogo } from "@/components/brand-logo";
import { PageHelpBanner } from "@/components/page-help-banner";
import { ensureWired } from "@/server/wiring";

ensureWired();

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    // Suspended/removed users with a live JWT are signed out via a route
    // handler (cookies cannot be cleared while rendering a layout).
    redirect("/logout");
  }
  const items = navFor(user.role);

  return (
    <div className="min-h-dvh">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 p-3">
          {/* จอเล็ก: โลโก้ | ปุ่มขวา แล้ว End Credit กลางบรรทัดถัดไป · จอใหญ่: สามช่อง End Credit อยู่ตรงกลาง */}
          <div className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
            <Link
              href="/"
              aria-label="ระบบคลังวัสดุ แผนกเทคโนโลยีธุรกิจดิจิทัล หน้าแรก"
              className="col-start-1 row-start-1 justify-self-start"
            >
              <BrandLogo />
            </Link>
            <Link
              href="/credits"
              className="col-span-2 row-start-2 justify-self-center rounded-full border border-primary/40 bg-gradient-to-r from-rose-500 via-amber-400 to-violet-500 bg-clip-text px-3 py-1 text-xs font-bold tracking-wide whitespace-nowrap text-transparent transition hover:border-primary sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:text-sm"
            >
              End Credit
            </Link>
            <div className="col-start-2 row-start-1 flex items-center justify-end gap-2 sm:col-start-3">
              <NotificationBell />
              <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline">{user.name}</span>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <Button type="submit" variant="outline" size="sm">
                  ออกจากระบบ
                </Button>
              </form>
            </div>
          </div>
          <MainNav items={items} />
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4">
        <PageHelpBanner />
        {children}
      </main>
    </div>
  );
}
