import { parseId } from "@/lib/id";
import { ItemImage } from "@/components/item-image";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/db";
import { todayBangkok } from "@/lib/dates";
import { requirePageRole } from "@/server/auth/session";
import { getItem } from "@/server/inventory/items";
import { availableQuantity } from "@/server/loans/availability";
import { AddToCart } from "./add-to-cart";

export const metadata = { title: "รายละเอียดของ" };

export default async function ItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole("BORROWER", "STAFF", "ADMIN");
  const id = parseId((await params).id);
  if (id === null) notFound();
  const item = await getItem(id);
  if (!item || !item.active) notFound();
  const today = todayBangkok();
  const avail = await availableQuantity(prisma, id, today, today);

  return (
    <div className="space-y-4">
      <Link
        href="/items"
        className="-ml-1 inline-flex min-h-8 items-center gap-1 rounded-md px-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft aria-hidden className="size-4" />
        กลับไปรายการของ
      </Link>
      {item.imagePath && <ItemImage src={item.imagePath} alt={item.name} className="max-w-md" />}
      <h1 className="text-xl font-semibold">{item.name}</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge variant="outline">{item.category.name}</Badge>
        <Badge variant={avail > 0 ? "default" : "secondary"}>พร้อมใช้งาน {avail}</Badge>
        <span className="text-muted-foreground">ยืมได้ไม่เกิน {item.maxLoanDays} วัน</span>
      </div>
      {item.description && <p className="whitespace-pre-wrap text-sm">{item.description}</p>}
      <AddToCart itemId={item.id} />
    </div>
  );
}
