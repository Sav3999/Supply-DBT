import Link from "next/link";
import { SearchX } from "lucide-react";
import type { LoanStatus } from "@prisma/client";
import { EmptyState } from "@/components/empty-state";
import { LoanStatusBadge } from "@/components/loan-status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatThaiDate, todayBangkok } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { requirePageRole } from "@/server/auth/session";
import { listLoansForStaff } from "@/server/loans/staff";
import { isOverdue } from "@/server/loans/status";

const TABS = [
  { key: "PENDING", label: "รออนุมัติ" },
  { key: "APPROVED", label: "รอส่งมอบ" },
  { key: "BORROWED", label: "กำลังยืม" },
  { key: "OVERDUE", label: "เกินกำหนด" },
  { key: "ALL", label: "ทั้งหมด" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export const metadata = { title: "คำขอยืม" };

export default async function StaffLoansPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requirePageRole("STAFF");
  const { status: statusParam, q } = await searchParams;
  const tab: TabKey = TABS.some((t) => t.key === statusParam) ? (statusParam as TabKey) : "PENDING";
  const loans = await listLoansForStaff({
    status: tab === "ALL" ? undefined : (tab as LoanStatus | "OVERDUE"),
    q,
  });
  const today = todayBangkok();
  const href = (status: TabKey) => `/staff/loans?status=${status}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">คำขอยืม</h1>
      <nav aria-label="สถานะคำขอ" className="flex flex-wrap gap-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={href(t.key)}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center rounded-md px-3 py-2 text-sm whitespace-nowrap transition-colors md:min-h-0",
              tab === t.key ? "bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <form className="flex gap-2">
        <input type="hidden" name="status" value={tab} />
        <Input name="q" defaultValue={q ?? ""} placeholder="ค้นหาชื่อผู้ยืม" aria-label="ค้นหาชื่อผู้ยืม" />
        <Button type="submit" size="lg">
          ค้นหา
        </Button>
      </form>

      {loans.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={q ? "ไม่พบคำขอที่ค้นหา" : "ไม่มีคำขอในสถานะนี้"}
          description={q ? "ลองใช้ชื่อผู้ยืมอื่น หรือล้างคำค้นหา" : "ลองเลือกแท็บอื่นเพื่อดูคำขอทั้งหมด"}
          action={
            q ? (
              <Link href={href(tab)} className={buttonVariants({ variant: "outline" })}>
                ล้างคำค้นหา
              </Link>
            ) : tab !== "ALL" ? (
              <Link href={href("ALL")} className={buttonVariants({ variant: "outline" })}>
                ดูคำขอทั้งหมด
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-2">
          {loans.map((l) => (
            <li key={l.id}>
              <Link
                href={`/staff/loans/${l.id}`}
                className="block space-y-1 rounded-lg border p-3 transition-colors hover:border-primary/40 hover:bg-brand-surface"
              >
                <div className="flex items-center justify-between gap-2">
                  <span>
                    <span className="font-medium">{l.borrower.name}</span>
                    {l.borrower.department.trim() && l.borrower.department.trim() !== "-" && (
                      <span className="text-sm text-muted-foreground"> · {l.borrower.department}</span>
                    )}
                  </span>
                  <LoanStatusBadge status={l.status} overdue={isOverdue(l, today)} />
                </div>
                <p className="text-sm">
                  {formatThaiDate(l.startDate)} – {formatThaiDate(l.dueDate)}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {l.items.map((i) => `${i.item.name} (${i.quantity} ชิ้น)`).join(", ")}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
