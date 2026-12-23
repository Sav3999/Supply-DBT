import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { LoanStatusBadge } from "@/components/loan-status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatThaiDate, todayBangkok } from "@/lib/dates";
import { requirePageRole } from "@/server/auth/session";
import { listMyLoans } from "@/server/loans/request";
import { isOverdue } from "@/server/loans/status";

export const metadata = { title: "คำขอของฉัน" };

export default async function MyLoansPage() {
  const user = await requirePageRole("BORROWER", "STAFF", "ADMIN");
  const loans = await listMyLoans(user);
  const today = todayBangkok();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">คำขอของฉัน</h1>
      {loans.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="ยังไม่มีคำขอ"
          description="เลือกของที่ต้องการยืม ใส่ในตะกร้า แล้วส่งคำขอได้เลย"
          action={
            <Link href="/items" className={buttonVariants()}>
              ไปที่รายการของ
            </Link>
          }
        />
      ) : (
        <ul className="space-y-2">
          {loans.map((l) => (
            <li key={l.id}>
              <Link
                href={`/my-loans/${l.id}`}
                className="block space-y-1 rounded-lg border p-3 transition-colors hover:border-primary/40 hover:bg-brand-surface"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm">
                    {formatThaiDate(l.startDate)} ถึง {formatThaiDate(l.dueDate)}
                  </span>
                  <LoanStatusBadge status={l.status} overdue={isOverdue(l, today)} />
                </div>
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
