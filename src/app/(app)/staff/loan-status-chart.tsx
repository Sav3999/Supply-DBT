"use client";

import { useState } from "react";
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
  const [hovered, setHovered] = useState<LoanStatus | null>(null);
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

  const centerCount = hovered ? data[hovered] : total;
  const centerLabel = hovered ? LOAN_STATUS_LABEL[hovered] : "คำขอยืมทั้งหมด";

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>สถานะคำขอยืม</CardTitle>
        <CardDescription>สัดส่วนคำขอยืมทั้งหมดตามสถานะ</CardDescription>
      </CardHeader>
      <CardContent className="items-center gap-4">
        <svg
          viewBox="0 0 160 160"
          className="size-40 shrink-0 sm:size-44"
          role="img"
          aria-label={`กราฟวงกลมสถานะคำขอยืมทั้งหมด ${total} รายการ`}
        >
          <circle cx="80" cy="80" r={R} fill="none" strokeWidth="20" className="stroke-muted" />
          <g className="chart-ring">
            {segments.map((seg) => {
              const active = hovered === seg.status;
              const dimmed = hovered !== null && !active;
              return (
                <circle
                  key={seg.status}
                  cx="80"
                  cy="80"
                  r={R}
                  fill="none"
                  strokeWidth={active ? 24 : 20}
                  stroke={STATUS_COLOR[seg.status]}
                  strokeDasharray={`${seg.len} ${C - seg.len}`}
                  strokeDashoffset={-seg.offset}
                  transform="rotate(-90 80 80)"
                  opacity={dimmed ? 0.3 : 1}
                  style={{ transition: "stroke-width 200ms ease, opacity 200ms ease" }}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered(seg.status)}
                  onMouseLeave={() => setHovered((cur) => (cur === seg.status ? null : cur))}
                >
                  <title>
                    {LOAN_STATUS_LABEL[seg.status]}: {seg.count.toLocaleString("th-TH")} รายการ
                  </title>
                </circle>
              );
            })}
          </g>
          <text
            x="80"
            y="78"
            textAnchor="middle"
            className="fill-foreground font-heading text-2xl font-semibold tabular-nums"
          >
            {centerCount.toLocaleString("th-TH")}
          </text>
          <text
            x="80"
            y="97"
            textAnchor="middle"
            className="fill-muted-foreground text-[10px]"
          >
            {centerLabel}
          </text>
        </svg>

        <ul className="w-full space-y-0.5">
          {ORDER.map((status) => {
            const count = data[status];
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            const active = hovered === status;
            const dimmed = hovered !== null && !active;
            return (
              <li key={status}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1 text-left text-sm outline-none transition-[background-color,opacity] duration-200 focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "bg-muted" : "hover:bg-muted/60",
                    count === 0 && !active && "opacity-50",
                    dimmed && "opacity-55",
                  )}
                  onMouseEnter={() => setHovered(status)}
                  onMouseLeave={() => setHovered((cur) => (cur === status ? null : cur))}
                  onFocus={() => setHovered(status)}
                  onBlur={() => setHovered((cur) => (cur === status ? null : cur))}
                  onClick={() => setHovered(status)}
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
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
