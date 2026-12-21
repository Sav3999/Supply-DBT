import type { LoanStatus } from "@prisma/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LOAN_STATUS_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { LoanStatusCounts } from "@/server/reports";

const ORDER: LoanStatus[] = ["PENDING", "APPROVED", "BORROWED", "RETURNED", "REJECTED", "CANCELLED"];

const STATUS_COLOR: Record<LoanStatus, string> = {
  PENDING: "var(--status-pending)",
  APPROVED: "var(--status-approved)",
  BORROWED: "var(--status-borrowed)",
  RETURNED: "var(--status-returned)",
  REJECTED: "var(--status-rejected)",
  CANCELLED: "var(--status-cancelled)",
};

export function LoanStatusChart({ data }: { data: LoanStatusCounts }) {
  const total = ORDER.reduce((sum, s) => sum + data[s], 0);
  const R = 56;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const segments = ORDER.flatMap((status) => {
    const count = data[status];
    if (count === 0) return [];
    const len = (count / total) * C;
    const segment = { status, count, len, offset };
    offset += len;
    return [segment];
  });

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>สถานะคำขอยืม</CardTitle>
        <CardDescription>สัดส่วนคำขอยืมทั้งหมดตามสถานะ</CardDescription>
      </CardHeader>
      <CardContent className="items-center gap-4">
        <svg
          viewBox="0 0 160 160"
          className="size-40 shrink-0"
          role="img"
          aria-label={`กราฟวงกลมสถานะคำขอยืมทั้งหมด ${total} รายการ`}
        >
          <circle cx="80" cy="80" r={R} fill="none" strokeWidth="20" className="stroke-muted" />
          {segments.map((seg) => (
            <circle
              key={seg.status}
              cx="80"
              cy="80"
              r={R}
              fill="none"
              strokeWidth="20"
              stroke={STATUS_COLOR[seg.status]}
              strokeDasharray={`${seg.len} ${C - seg.len}`}
              strokeDashoffset={-seg.offset}
              transform="rotate(-90 80 80)"
            >
              <title>
                {LOAN_STATUS_LABEL[seg.status]}: {seg.count.toLocaleString("th-TH")} รายการ
              </title>
            </circle>
          ))}
          <text
            x="80"
            y="78"
            textAnchor="middle"
            className="fill-foreground font-heading text-2xl font-semibold tabular-nums"
          >
            {total.toLocaleString("th-TH")}
          </text>
          <text x="80" y="97" textAnchor="middle" className="fill-muted-foreground text-[10px]">
            คำขอยืมทั้งหมด
          </text>
        </svg>

        <ul className="w-full space-y-1.5">
          {ORDER.map((status) => {
            const count = data[status];
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <li
                key={status}
                className={cn(
                  "flex items-center justify-between gap-3 text-sm",
                  count === 0 && "opacity-50",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: STATUS_COLOR[status] }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{LOAN_STATUS_LABEL[status]}</span>
                </span>
                <span className="shrink-0 text-xs tabular-nums">
                  <span className="font-semibold text-foreground">{count.toLocaleString("th-TH")}</span>
                  <span className="ml-1.5 text-muted-foreground">{pct}%</span>
                </span>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
