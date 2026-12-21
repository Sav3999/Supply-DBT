"use client";

import { useState } from "react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { MonthlyLoanCount } from "@/server/reports";

const W = 640;
const H = 250;
const PAD = { top: 34, right: 12, bottom: 34, left: 40 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;
const BASE_Y = PAD.top + PLOT_H;

function yAxis(maxCount: number) {
  const max = Math.max(1, maxCount);
  const rawStep = max / 4;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const norm = rawStep / mag;
  const step = Math.max(1, Math.round((norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag));
  const yMax = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= yMax; v += step) ticks.push(v);
  return { yMax, ticks };
}

function topRoundedBar(x: number, y: number, w: number, h: number, radius = 7) {
  const r = Math.min(radius, w / 2, h);
  return `M ${x} ${y + h} V ${y + r} Q ${x} ${y} ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h} Z`;
}

export function LoanTrendChart({ data }: { data: MonthlyLoanCount[] }) {
  const [active, setActive] = useState<number | null>(null);
  const n = Math.max(data.length, 1);
  const band = PLOT_W / n;
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const maxCount = Math.max(0, ...data.map((d) => d.count));
  const { yMax, ticks } = yAxis(maxCount);
  const barW = Math.min(44, band * 0.5);

  const last = data[data.length - 1]?.count ?? 0;
  const prev = data[data.length - 2]?.count ?? 0;
  const delta = last - prev;
  const deltaText =
    delta === 0
      ? "เท่ากับเดือนก่อน"
      : `${delta > 0 ? "+" : "−"}${Math.abs(delta).toLocaleString("th-TH")} จากเดือนก่อน`;
  const deltaClass =
    delta > 0
      ? "bg-status-returned-bg text-status-returned"
      : delta < 0
        ? "bg-status-rejected-bg text-status-rejected"
        : "bg-muted text-muted-foreground";
  const DeltaIcon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;

  const activeData = active === null ? null : data[active];
  const activeLeftPct = active === null ? 50 : ((PAD.left + band * (active + 0.5)) / W) * 100;

  return (
    <Card className="h-full overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle>คำขอยืมย้อนหลัง {n} เดือน</CardTitle>
          <CardDescription>จำนวนคำขอยืมที่ส่งเข้ามาในแต่ละเดือน (ตามเวลาไทย)</CardDescription>
        </div>
        <div className="text-right">
          <p className="font-heading text-3xl leading-none font-semibold tabular-nums">
            {total.toLocaleString("th-TH")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">คำขอยืมทั้งหมด</p>
          <span
            className={cn(
              "mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
              deltaClass,
            )}
          >
            <DeltaIcon className="size-3.5" aria-hidden="true" />
            {deltaText}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative">
          {activeData && (
            <div
              className={cn(
                "pointer-events-none absolute top-0 z-10 rounded-lg border bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap shadow-md",
                active === 0 ? "left-0" : active === n - 1 ? "right-0" : "-translate-x-1/2",
              )}
              style={active !== 0 && active !== n - 1 ? { left: `${activeLeftPct}%` } : undefined}
            >
              <p className="font-medium text-foreground">{activeData.fullLabel}</p>
              <p className="mt-0.5 text-muted-foreground">
                <span className="font-semibold text-foreground tabular-nums">
                  {activeData.count.toLocaleString("th-TH")}
                </span>{" "}
                รายการ
              </p>
            </div>
          )}

          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full select-none"
            role="group"
            aria-label={`กราฟแท่งจำนวนคำขอยืมย้อนหลัง ${n} เดือน รวม ${total} รายการ`}
          >
            <defs>
              <linearGradient id="loan-bar-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brand-blue)" stopOpacity="1" />
                <stop offset="100%" stopColor="var(--logo-cyan)" stopOpacity="0.85" />
              </linearGradient>
            </defs>

            {/* แถบไฮไลต์คอลัมน์ที่กำลังดู */}
            {data.map((d, i) => (
              <rect
                key={`bg-${d.key}`}
                x={PAD.left + band * i + 2}
                y={PAD.top}
                width={Math.max(band - 4, 0)}
                height={PLOT_H}
                rx={8}
                className={cn(
                  "pointer-events-none transition-colors",
                  active === i ? "fill-brand-tint" : "fill-transparent",
                )}
              />
            ))}

            {/* เส้นกริดและป้ายแกน Y */}
            {ticks.map((tick) => {
              const y = BASE_Y - (tick / yMax) * PLOT_H;
              return (
                <g key={`tick-${tick}`}>
                  <line
                    x1={PAD.left}
                    x2={W - PAD.right}
                    y1={y}
                    y2={y}
                    className={cn("stroke-border", tick === 0 ? "stroke-1" : "stroke-1 opacity-70")}
                  />
                  <text
                    x={PAD.left - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-muted-foreground text-[10px] tabular-nums"
                  >
                    {tick.toLocaleString("th-TH")}
                  </text>
                </g>
              );
            })}

            {total === 0 && (
              <text
                x={PAD.left + PLOT_W / 2}
                y={PAD.top + PLOT_H / 2}
                textAnchor="middle"
                className="fill-muted-foreground text-xs"
              >
                ยังไม่มีคำขอยืมในช่วงนี้
              </text>
            )}

            {/* แท่งกราฟ แต่ละคอลัมน์โฟกัส/ชี้ได้ */}
            {data.map((d, i) => {
              const cx = PAD.left + band * (i + 0.5);
              const x = cx - barW / 2;
              const h = (d.count / yMax) * PLOT_H;
              const y = BASE_Y - h;
              const dimmed = active !== null && active !== i;
              return (
                <g
                  key={d.key}
                  tabIndex={0}
                  role="img"
                  aria-label={`${d.fullLabel}: ${d.count.toLocaleString("th-TH")} รายการ`}
                  className="cursor-default outline-none"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive((cur) => (cur === i ? null : cur))}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive((cur) => (cur === i ? null : cur))}
                >
                  <rect
                    x={PAD.left + band * i}
                    y={PAD.top}
                    width={band}
                    height={PLOT_H}
                    fill="transparent"
                  />
                  {d.count > 0 && (
                    <>
                      <path
                        d={topRoundedBar(x, y, barW, h)}
                        fill="url(#loan-bar-gradient)"
                        className={cn("transition-opacity", dimmed ? "opacity-45" : "opacity-100")}
                      />
                      <text
                        x={cx}
                        y={y - 8}
                        textAnchor="middle"
                        className={cn(
                          "fill-foreground text-[11px] font-semibold tabular-nums transition-opacity",
                          dimmed ? "opacity-45" : "opacity-100",
                        )}
                      >
                        {d.count.toLocaleString("th-TH")}
                      </text>
                    </>
                  )}
                  <text
                    x={cx}
                    y={H - 12}
                    textAnchor="middle"
                    className={cn(
                      "text-[11px] transition-colors",
                      active === i || (active === null && i === n - 1)
                        ? "fill-foreground font-medium"
                        : "fill-muted-foreground",
                    )}
                  >
                    {d.shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <table className="sr-only">
          <caption>จำนวนคำขอยืมย้อนหลัง {n} เดือน</caption>
          <thead>
            <tr>
              <th scope="col">เดือน</th>
              <th scope="col">จำนวนคำขอยืม (รายการ)</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.key}>
                <th scope="row">{d.fullLabel}</th>
                <td>{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
