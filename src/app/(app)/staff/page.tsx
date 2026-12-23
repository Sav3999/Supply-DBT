import Link from "next/link";
import { AlertTriangle, CalendarClock, Clock, PackageCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { todayBangkok } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { requirePageRole } from "@/server/auth/session";
import { dashboardCounts, loanStatusCounts, monthlyLoanCounts } from "@/server/reports";
import { LoanStatusChart } from "./loan-status-chart";
import { LoanTrendChart } from "./loan-trend-chart";

export const dynamic = "force-dynamic";

export const metadata = { title: "แดชบอร์ดเจ้าหน้าที่" };

export default async function StaffDashboardPage() {
  await requirePageRole("STAFF");
  const today = todayBangkok();
  const [c, monthlyLoans, statusCounts] = await Promise.all([
    dashboardCounts(today),
    monthlyLoanCounts(today),
    loanStatusCounts(),
  ]);
  const cards = [
    { label: "รออนุมัติ", n: c.pending, href: "/staff/loans?status=PENDING", icon: Clock },
    {
      label: "รอส่งมอบวันนี้",
      n: c.toHandOverToday,
      href: "/staff/loans?status=APPROVED",
      icon: PackageCheck,
    },
    {
      label: "ครบกำหนดคืนวันนี้",
      n: c.dueToday,
      href: "/staff/loans?status=BORROWED",
      icon: CalendarClock,
    },
    {
      label: "เกินกำหนด",
      n: c.overdue,
      href: "/staff/loans?status=OVERDUE",
      warn: true,
      icon: AlertTriangle,
    },
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">แดชบอร์ดเจ้าหน้าที่</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((x, idx) => {
          const Icon = x.icon;
          const iconClass =
            x.warn && x.n > 0
              ? "bg-status-rejected-bg text-status-rejected"
              : x.n === 0
                ? "bg-muted text-muted-foreground"
                : "bg-brand-tint text-primary group-hover:bg-primary group-hover:text-primary-foreground";
          return (
            <Link
              key={x.href}
              href={x.href}
              className="chart-rise block h-full"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <Card className="group h-full transition-all duration-200 hover:bg-brand-surface hover:ring-primary/40 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-sm">
                <CardContent className="flex flex-row items-start justify-between gap-3 py-4">
                  <div className="space-y-2">
                    <p className="min-h-10 text-sm text-muted-foreground sm:min-h-0">{x.label}</p>
                    <p
                      className={cn(
                        "font-heading text-4xl leading-none font-semibold tabular-nums",
                        x.warn && x.n > 0
                          ? "text-status-overdue"
                          : x.n === 0
                            ? "text-muted-foreground"
                            : "text-foreground",
                      )}
                    >
                      {x.n.toLocaleString("th-TH")}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
                      iconClass,
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LoanTrendChart data={monthlyLoans} />
        </div>
        <LoanStatusChart data={statusCounts} />
      </div>
    </div>
  );
}
