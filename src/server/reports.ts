import { parseId } from "@/lib/id";
import type { LoanStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { LOAN_STATUS_LABEL } from "@/lib/labels";
import { formatDateOnly, parseDateOnly, todayBangkok } from "@/lib/dates";

// ---------- dashboard ----------

export async function dashboardCounts(today: Date) {
  const [pending, toHandOverToday, dueToday, overdue] = await Promise.all([
    prisma.loan.count({ where: { status: "PENDING" } }),
    prisma.loan.count({ where: { status: "APPROVED", startDate: { lte: today } } }),
    prisma.loan.count({ where: { status: "BORROWED", dueDate: today } }),
    prisma.loan.count({ where: { status: "BORROWED", dueDate: { lt: today } } }),
  ]);
  return { pending, toHandOverToday, dueToday, overdue };
}

export type MonthlyLoanCount = { key: string; shortLabel: string; fullLabel: string; count: number };

/** จำนวนคำขอยืมที่สร้างในแต่ละเดือนย้อนหลัง (รวมเดือนปัจจุบัน) ตามเวลาไทย */
export async function monthlyLoanCounts(today: Date, months = 6): Promise<MonthlyLoanCount[]> {
  const first = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - (months - 1), 1));
  // ต้นเดือนตามเวลาไทย = 00:00 UTC ของวันที่ 1 ลบ 7 ชั่วโมง (Asia/Bangkok = UTC+7 คงที่)
  const startUtc = new Date(first.getTime() - 7 * 3_600_000);
  const rows = await prisma.loan.findMany({
    where: { createdAt: { gte: startUtc } },
    select: { createdAt: true },
  });
  const shortFmt = new Intl.DateTimeFormat("th-TH", { month: "short", timeZone: "UTC" });
  const fullFmt = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" });
  const buckets: MonthlyLoanCount[] = [];
  const index = new Map<string, number>();
  for (let i = 0; i < months; i++) {
    const d = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    index.set(key, buckets.length);
    buckets.push({ key, shortLabel: shortFmt.format(d), fullLabel: fullFmt.format(d), count: 0 });
  }
  for (const r of rows) {
    const bkk = todayBangkok(r.createdAt);
    const key = `${bkk.getUTCFullYear()}-${String(bkk.getUTCMonth() + 1).padStart(2, "0")}`;
    const i = index.get(key);
    if (i !== undefined) buckets[i].count++;
  }
  return buckets;
}

export type LoanStatusCounts = Record<LoanStatus, number>;

/** จำนวนคำขอยืมทั้งหมดในแต่ละสถานะ (สำหรับกราฟสัดส่วนในแดชบอร์ด) */
export async function loanStatusCounts(): Promise<LoanStatusCounts> {
  const rows = await prisma.loan.groupBy({ by: ["status"], _count: { _all: true } });
  const counts: LoanStatusCounts = {
    PENDING: 0,
    APPROVED: 0,
    BORROWED: 0,
    RETURNED: 0,
    REJECTED: 0,
    CANCELLED: 0,
  };
  for (const row of rows) counts[row.status] = row._count._all;
  return counts;
}

// ---------- history ----------

export type HistoryFilter = { borrowerQ?: string; itemId?: number; from?: Date; to?: Date; status?: LoanStatus };

export type HistoryRow = {
  loanId: number;
  borrowerName: string;
  department: string;
  items: string;
  startDate: Date;
  dueDate: Date;
  status: LoanStatus;
  returnedAt: Date | null;
};

const STATUSES = Object.keys(LOAN_STATUS_LABEL) as LoanStatus[];

function validDate(s: string | undefined): Date | undefined {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined;
  const d = parseDateOnly(s);
  return Number.isNaN(d.getTime()) || formatDateOnly(d) !== s ? undefined : d;
}

export function parseHistoryFilter(params: URLSearchParams | Record<string, string | undefined>): HistoryFilter {
  const get = (k: string): string | undefined =>
    (params instanceof URLSearchParams ? params.get(k) : params[k]) ?? undefined;
  const borrower = get("borrower")?.trim();
  const itemId = get("itemId")?.trim();
  const status = get("status");
  return {
    borrowerQ: borrower || undefined,
    itemId: parseId(itemId) ?? undefined,
    from: validDate(get("from")),
    to: validDate(get("to")),
    status: STATUSES.find((s) => s === status),
  };
}

export async function searchHistory(filter: HistoryFilter, take = 200): Promise<HistoryRow[]> {
  const where: Prisma.LoanWhereInput = {};
  if (filter.borrowerQ) where.borrower = { name: { contains: filter.borrowerQ, mode: "insensitive" } };
  if (filter.itemId) where.items = { some: { itemId: filter.itemId } };
  if (filter.status) where.status = filter.status;
  if (filter.from || filter.to) {
    where.startDate = { ...(filter.from ? { gte: filter.from } : {}), ...(filter.to ? { lte: filter.to } : {}) };
  }
  const loans = await prisma.loan.findMany({
    where,
    orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
    take,
    include: {
      borrower: { select: { name: true, department: true } },
      items: {
        orderBy: { id: "asc" },
        include: { item: true, assets: { include: { asset: true }, orderBy: { asset: { assetTag: "asc" } } } },
      },
    },
  });
  return loans.map((l) => ({
    loanId: l.id,
    borrowerName: l.borrower.name,
    department: l.borrower.department,
    items: l.items
      .map((li) => {
        if (li.item.kind === "QUANTITY") return `${li.item.name} ${li.quantity} ชิ้น`;
        const tags = li.assets.map((a) => a.asset.assetTag);
        return tags.length ? `${li.item.name} (${tags.join(", ")})` : li.item.name;
      })
      .join(", "),
    startDate: l.startDate,
    dueDate: l.dueDate,
    status: l.status,
    returnedAt: l.returnedAt,
  }));
}

const CSV_HEADER = ["เลขที่", "ผู้ยืม", "ชั้นปี", "รายการ", "วันยืม", "กำหนดคืน", "สถานะ", "วันที่คืน"];

/** ข้อความอิสระ: กัน formula injection ใน Excel ด้วย ' นำหน้าค่าที่ขึ้นต้นด้วย = + - @ tab CR (แล้วจึง quote ตาม RFC 4180) */
function csvText(v: string): string {
  // a lone "-" (empty field placeholder) can't be a formula; prefixing it shows '- in Excel
  return csvCell(v !== "-" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
}

function csvCell(v: string): string {
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function historyToCsv(rows: HistoryRow[]): string {
  const lines = [CSV_HEADER.join(",")];
  for (const r of rows) {
    lines.push(
      [
        String(r.loanId),
        r.borrowerName,
        r.department,
        r.items,
      ].map((v, i) => (i === 0 ? csvCell(v) : csvText(v))).join(",") +
        "," +
        [
          formatDateOnly(r.startDate),
          formatDateOnly(r.dueDate),
          LOAN_STATUS_LABEL[r.status],
          r.returnedAt ? formatDateOnly(todayBangkok(r.returnedAt)) : "",
        ]
          .map(csvCell)
          .join(","),
    );
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}

// ---------- audit ----------

export async function listAudit(filter: { action?: string; take?: number } = {}) {
  const logs = await prisma.auditLog.findMany({
    where: filter.action ? { action: filter.action } : {},
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: filter.take ?? 200,
  });
  const ids = [...new Set(logs.map((l) => l.actorId))];
  const users = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }) : [];
  const names = new Map(users.map((u) => [u.id, u.name]));
  return logs.map((l) => ({ ...l, actorName: names.get(l.actorId) ?? null }));
}
