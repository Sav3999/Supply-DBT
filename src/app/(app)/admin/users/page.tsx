import Link from "next/link";
import { Users } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { requirePageRole } from "@/server/auth/session";
import { listUsers } from "@/server/users";
import { activateAction, approveAction, rejectAction, setRoleAction, suspendAction } from "./actions";
import { ROLE_LABEL } from "@/lib/labels";
import { ActionButton, RoleSelect } from "./user-controls";

const STATUS_LABEL = { PENDING: "รอยืนยัน", ACTIVE: "ใช้งาน", SUSPENDED: "ถูกระงับ" } as const;

export const metadata = { title: "จัดการผู้ใช้" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string }>;
}) {
  const actor = await requirePageRole("ADMIN");
  const { tab: tabParam, q } = await searchParams;
  const tab = tabParam === "all" ? "all" : "pending";
  const users = await listUsers(actor, tab === "pending" ? { status: "PENDING" } : { q });

  const tabClass = (active: boolean) =>
    cn(
      "inline-flex min-h-10 items-center rounded-md px-3 py-2 text-sm whitespace-nowrap transition-colors md:min-h-0",
      active ? "bg-primary text-primary-foreground" : "hover:bg-muted",
    );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">จัดการผู้ใช้</h1>
      <div className="flex flex-wrap gap-1">
        <Link
          href="/admin/users?tab=pending"
          aria-current={tab === "pending" ? "page" : undefined}
          className={tabClass(tab === "pending")}
        >
          รอยืนยัน
        </Link>
        <Link
          href="/admin/users?tab=all"
          aria-current={tab === "all" ? "page" : undefined}
          className={tabClass(tab === "all")}
        >
          ผู้ใช้ทั้งหมด
        </Link>
      </div>

      {tab === "all" && (
        <form className="flex gap-2">
          <input type="hidden" name="tab" value="all" />
          <Input name="q" defaultValue={q ?? ""} placeholder="ค้นหาชื่อ อีเมล หรือชั้นปี" aria-label="ค้นหาชื่อ อีเมล หรือชั้นปี" />
          <Button type="submit" className="h-10">
            ค้นหา
          </Button>
        </form>
      )}

      {users.length === 0 ? (
        tab === "pending" ? (
          <EmptyState
            icon={Users}
            title="ไม่มีผู้ใช้รอยืนยัน"
            description="เมื่อมีผู้สมัครใหม่ ระบบจะแสดงรายชื่อให้ยืนยันที่นี่"
          />
        ) : (
          <EmptyState
            icon={Users}
            title="ไม่พบผู้ใช้"
            description="ลองค้นด้วยชื่อ อีเมล หรือชั้นปีอื่น"
            action={
              q ? (
                <Link href="/admin/users?tab=all" className={buttonVariants({ variant: "outline" })}>
                  ล้างคำค้นหา
                </Link>
              ) : undefined
            }
          />
        )
      ) : (
        <>
          <p className="text-xs text-muted-foreground sm:hidden">เลื่อนตารางซ้าย-ขวาเพื่อดูคอลัมน์อื่น</p>
          <div className="overflow-x-auto">
            <Table className="min-w-[820px]">
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อ</TableHead>
                <TableHead>อีเมล</TableHead>
                <TableHead>ชั้นปี</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead>บทบาท</TableHead>
                <TableHead>การดำเนินการ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.department}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        u.status === "ACTIVE" ? "default" : u.status === "PENDING" ? "secondary" : "destructive"
                      }
                    >
                      {STATUS_LABEL[u.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {u.status === "PENDING" || u.id === actor.id ? (
                      ROLE_LABEL[u.role]
                    ) : (
                      <RoleSelect action={setRoleAction} userId={u.id} role={u.role} />
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      {u.status === "PENDING" && (
                        <>
                          <ActionButton action={approveAction} userId={u.id} label="ยืนยัน" />
                          <ActionButton
                            action={rejectAction}
                            userId={u.id}
                            label="ปฏิเสธ"
                            variant="destructive"
                            confirmText={`ปฏิเสธผู้สมัคร “${u.name}” ใช่ไหม? บัญชีนี้จะถูกลบ และต้องสมัครใหม่`}
                          />
                        </>
                      )}
                      {u.status === "ACTIVE" && u.id !== actor.id && (
                        <ActionButton
                          action={suspendAction}
                          userId={u.id}
                          label="ระงับ"
                          variant="outline"
                          confirmText={`ระงับบัญชี “${u.name}” ใช่ไหม? ผู้ใช้จะเข้าสู่ระบบไม่ได้จนกว่าจะเปิดใช้อีกครั้ง`}
                        />
                      )}
                      {u.status === "SUSPENDED" && (
                        <ActionButton action={activateAction} userId={u.id} label="เปิดใช้" variant="outline" />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </>
      )}
    </div>
  );
}
