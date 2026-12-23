import { parseId } from "@/lib/id";
import { ItemImage } from "@/components/item-image";
import { CartLink } from "@/components/cart-link";
import { EmptyState } from "@/components/empty-state";
import { PackageSearch } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { prisma } from "@/lib/db";
import { todayBangkok } from "@/lib/dates";
import { requirePageRole } from "@/server/auth/session";
import { listCategories } from "@/server/inventory/categories";
import { listItems } from "@/server/inventory/items";
import { availableQuantity } from "@/server/loans/availability";

export const metadata = { title: "รายการของ" };

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoryId?: string }>;
}) {
  await requirePageRole("BORROWER", "STAFF", "ADMIN");
  const { q, categoryId } = await searchParams;
  const [items, categories] = await Promise.all([
    listItems({ q, categoryId: parseId(categoryId) ?? undefined }),
    listCategories(),
  ]);
  const today = todayBangkok();
  const avail = await Promise.all(items.map((i) => availableQuantity(prisma, i.id, today, today)));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">รายการของ</h1>
        <CartLink />
      </div>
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
              <Link href="/items" className={buttonVariants({ variant: "outline" })}>
                ล้างตัวกรอง
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon={PackageSearch}
            title="ยังไม่มีรายการของ"
            description="เมื่อเจ้าหน้าที่เพิ่มรายการของ ระบบจะแสดงรายการให้เลือกที่นี่"
          />
        )
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3">
          {items.map((i, idx) => (
            <Link key={i.id} href={`/items/${i.id}`} className="group block">
              <Card className="h-full gap-3 p-3 transition-[background-color,box-shadow] duration-200 group-hover:bg-brand-surface group-hover:ring-primary/40 sm:gap-4 sm:p-4">
                <ItemImage src={i.imagePath} alt={i.name} />
                <div className="space-y-1">
                  <p className="leading-snug font-medium group-hover:text-primary">{i.name}</p>
                  <p className="text-sm text-muted-foreground">{i.category.name}</p>
                  <Badge variant={avail[idx] > 0 ? "default" : "secondary"}>พร้อมใช้งาน {avail[idx]}</Badge>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
