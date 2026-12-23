import { FolderOpen } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requirePageRole } from "@/server/auth/session";
import { listCategories } from "@/server/inventory/categories";
import { createCategoryAction, deleteCategoryAction, renameCategoryAction } from "./actions";
import { AddCategoryForm, DeleteForm, RenameForm } from "./category-controls";

export const metadata = { title: "จัดการหมวดหมู่" };

export default async function AdminCategoriesPage() {
  await requirePageRole("ADMIN");
  const categories = await listCategories();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">จัดการหมวดหมู่</h1>
      <AddCategoryForm action={createCategoryAction} />
      {categories.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="ยังไม่มีหมวดหมู่"
          description="เพิ่มหมวดหมู่แรกได้จากช่องด้านบน"
        />
      ) : (
        <>
          <p className="text-xs text-muted-foreground sm:hidden">เลื่อนตารางซ้าย-ขวาเพื่อดูคอลัมน์อื่น</p>
          <div className="overflow-x-auto">
            <Table className="min-w-[560px]">
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อหมวดหมู่</TableHead>
                <TableHead>จำนวนของ</TableHead>
                <TableHead>การดำเนินการ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <RenameForm action={renameCategoryAction} id={c.id} name={c.name} />
                  </TableCell>
                  <TableCell>{c._count.items}</TableCell>
                  <TableCell>
                    <DeleteForm action={deleteCategoryAction} id={c.id} name={c.name} itemCount={c._count.items} />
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
