import Link from "next/link";
import { BellOff } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { requirePageRole } from "@/server/auth/session";
import { listNotifications } from "@/server/notifications";
import { markAllReadAction } from "./actions";

const fmt = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" });

export const metadata = { title: "การแจ้งเตือน" };

export default async function NotificationsPage() {
  const user = await requirePageRole("BORROWER", "STAFF", "ADMIN");
  const items = await listNotifications(user.id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">การแจ้งเตือน</h1>
        {items.some((n) => !n.readAt) && (
          <form action={markAllReadAction}>
            <Button type="submit" variant="outline" size="sm">
              อ่านทั้งหมด
            </Button>
          </form>
        )}
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="ยังไม่มีการแจ้งเตือน"
          description="เมื่อคำขอของคุณมีความคืบหน้า หรือมีของใกล้ครบกำหนดคืน ระบบจะแจ้งให้ทราบที่นี่"
        />
      ) : (
        <ul className="space-y-2">
          {items.map((n) => {
            const body = (
              <>
                <p className={n.readAt ? "text-sm" : "text-sm font-semibold"}>
                  {!n.readAt && <span className="sr-only">ยังไม่อ่าน: </span>}
                  {n.message}
                </p>
                <p className="text-xs text-muted-foreground">{fmt.format(n.createdAt)}</p>
              </>
            );
            const itemClass = cn(
              "flex items-start gap-3 rounded-lg border p-3 transition-colors",
              !n.readAt && "border-primary/30 bg-brand-surface/60",
              n.link && "hover:bg-muted",
            );
            return (
              <li key={n.id} className={itemClass}>
                {!n.readAt && <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                {n.link ? (
                  <Link href={n.link} className="block min-w-0 flex-1">
                    {body}
                  </Link>
                ) : (
                  <div className="min-w-0 flex-1">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
