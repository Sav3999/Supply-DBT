import { parseId } from "@/lib/id";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requirePageRole } from "@/server/auth/session";
import { listCategories } from "@/server/inventory/categories";
import { listItems } from "@/server/inventory/items";
import { createItemAction } from "./actions";
import { ItemForm } from "./item-controls";

export const metadata = { title: "จัดการของ" };

export default async function StaffItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoryId?: string; new?: string }>;
}) {
  await requirePageRole("STAFF");
  const { q, categoryId, new: isNew } = await searchParams;
  const [items, categories] = await Promise.all([
    listItems({ q, categoryId: parseId(categoryId) ?? undefined, includeInactive: true }),
    listCategories(),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">จัดการของ</h1>
        <Link href="/staff/items?new=1" className={buttonVariants()}>
          เพิ่มของ
        </Link>
      </div>

      {isNew && (
        <div className="rounded-lg border p-4">
          <h2 className="mb-3 font-medium">เพิ่มของใหม่</h2>
          <ItemForm action={createItemAction} categories={categories} />
        </div>
      )}

      <form className="flex flex-wrap gap-2">
        <Input name="q" defaultValue={q ?? ""} placeholder="ค้นหาชื่อของ" aria-label="ค้นหาชื่อของ" className="min-w-32 flex-1" />
        <select
          name="categoryId"
          defaultValue={categoryId ?? ""}
          aria-label="หมวดหมู่"
          className="h-10 rounded-lg border border-input bg-background px-2 text-base md:text-sm"
        >
          <option value="">ทุกหมวดหมู่</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <Button type="submit" className="h-10">
          ค้นหา
        </Button>
      </form>

      {items.length === 0 ? (
        q || categoryId ? (
          <EmptyState
            icon={PackageSearch}
            title="ไม่พบของที่ค้นหา"
            description="ลองใช้คำค้นอื่น หรือล้างตัวกรองเพื่อดูรายการของทั้งหมด"
            action={
              <Link href="/staff/items" className={buttonVariants({ variant: "outline" })}>
                ล้างตัวกรอง
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon={PackageSearch}
            title="ยังไม่มีรายการของ"
            description="กด “เพิ่มของ” ด้านบนเพื่อเพิ่มรายการแรก"
          />
        )
      ) : (
        <>
          <p className="text-xs text-muted-foreground sm:hidden">เลื่อนตารางซ้าย-ขวาเพื่อดูคอลัมน์อื่น</p>
          <div className="overflow-x-auto">
            <Table className="min-w-[680px]">
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อ</TableHead>
                <TableHead>หมวดหมู่</TableHead>
                <TableHead>ประเภท</TableHead>
                <TableHead>จำนวน</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="text-right">จัดการ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((i) => (
                <TableRow key={i.id}>
                  <TableCell>
                    <Link href={`/staff/items/${i.id}`} className="underline-offset-4 hover:underline">
                      {i.name}
                    </Link>
                  </TableCell>
                  <TableCell>{i.category.name}</TableCell>
                  <TableCell>{i.kind === "SERIALIZED" ? "มีเลขครุภัณฑ์" : "นับเป็นจำนวน"}</TableCell>
                  <TableCell>{i.kind === "SERIALIZED" ? i.assets.length : i.totalQuantity}</TableCell>
                  <TableCell>
                    <Badge variant={i.active ? "default" : "secondary"}>{i.active ? "เปิดใช้งาน" : "ปิดใช้งาน"}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/staff/items/${i.id}`}
                      aria-label={`แก้ไข ${i.name}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      แก้ไข
                    </Link>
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
