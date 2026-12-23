"use client";

import { useState } from "react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { MonthlyLoanCount } from "@/server/reports";

const W = 520;
const H = 230;
const PAD = { top: 30, right: 10, bottom: 32, left: 34 };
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

type Point = { x: number; y: number };

/** เส้นโค้ง monotone cubic ผ่านทุกจุดโดยไม่แกว่งหรือทะลุต่ำกว่าศูนย์ */
function smoothLinePath(pts: Point[]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) return `M ${pts[0].x} ${pts[0].y}`;

  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x;
    slope[i] = (pts[i + 1].y - pts[i].y) / dx[i];
  }
  const tangent = new Array<number>(n).fill(0);
  tangent[0] = slope[0];
  tangent[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slope[i - 1] * slope[i] <= 0) {
      tangent[i] = 0;
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      tangent[i] = (w1 + w2) / (w1 / slope[i - 1] + w2 / slope[i]);
    }
  }

  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i];
    const cp1x = pts[i].x + h / 3;
    const cp1y = pts[i].y + (tangent[i] * h) / 3;
    const cp2x = pts[i + 1].x - h / 3;
    const cp2y = pts[i + 1].y - (tangent[i + 1] * h) / 3;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
  }
  return d;
}

export function LoanTrendChart({ data }: { data: MonthlyLoanCount[] }) {
  const [active, setActive] = useState<number | null>(null);
  const n = Math.max(data.length, 1);
  const band = PLOT_W / n;
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const maxCount = Math.max(0, ...data.map((d) => d.count));
  const { yMax, ticks } = yAxis(maxCount);

  const points: Point[] = data.map((d, i) => ({
    x: PAD.left + band * (i + 0.5),
    y: BASE_Y - (d.count / yMax) * PLOT_H,
  }));
  const linePath = smoothLinePath(points);
  const areaPath =
    linePath && points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${BASE_Y} L ${points[0].x} ${BASE_Y} Z`
      : "";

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
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>คำขอยืมย้อนหลัง {n} เดือน</CardTitle>
          <CardDescription>จำนวนคำขอยืมที่ส่งเข้ามาในแต่ละเดือน (ตามเวลาไทย)</CardDescription>
        </div>
        <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-0">
          <div className="text-left sm:text-right">
            <p className="font-heading text-3xl leading-none font-semibold tabular-nums">
              {total.toLocaleString("th-TH")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">คำขอยืมทั้งหมด</p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium sm:mt-2",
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
            aria-label={`กราฟเส้นจำนวนคำขอยืมย้อนหลัง ${n} เดือน รวม ${total} รายการ`}
          >
            <defs>
              <linearGradient id="loan-line-gradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--brand-blue)" />
                <stop offset="100%" stopColor="var(--logo-cyan)" />
              </linearGradient>
              <linearGradient id="loan-area-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brand-blue)" stopOpacity="0.26" />
                <stop offset="100%" stopColor="var(--brand-blue)" stopOpacity="0.02" />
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
                    className="fill-muted-foreground text-[14px] tabular-nums sm:text-xs"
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
                className="fill-muted-foreground text-[14px] sm:text-xs"
              >
                ยังไม่มีคำขอยืมในช่วงนี้
              </text>
            )}

            {/* พื้นที่ใต้เส้นและเส้นกราฟ */}
            {total > 0 && (
              <g className="pointer-events-none">
                {areaPath && <path d={areaPath} fill="url(#loan-area-gradient)" className="chart-area" />}
                {linePath && (
                  <path
                    d={linePath}
                    pathLength={1}
                    fill="none"
                    stroke="url(#loan-line-gradient)"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="chart-line"
                  />
                )}
              </g>
            )}

            {/* จุดข้อมูล แต่ละเดือนโฟกัส/ชี้ได้ */}
            {data.map((d, i) => {
              const pt = points[i];
              const isActive = active === i;
              const dimmed = active !== null && !isActive;
              return (
                <g
                  key={d.key}
                  tabIndex={0}
                  role="img"
                  aria-label={`${d.fullLabel}: ${d.count.toLocaleString("th-TH")} รายการ`}
                  className="group cursor-default outline-none"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive((cur) => (cur === i ? null : cur))}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive((cur) => (cur === i ? null : cur))}
                  onClick={() => setActive(i)}
                >
                  <rect
                    x={PAD.left + band * i}
                    y={PAD.top}
                    width={band}
                    height={PLOT_H}
                    fill="transparent"
                    strokeWidth={2}
                    className="stroke-transparent group-focus-visible:stroke-ring"
                  />
                  {isActive && (
                    <line
                      x1={pt.x}
                      x2={pt.x}
                      y1={PAD.top}
                      y2={BASE_Y}
                      stroke="var(--brand-blue)"
                      strokeOpacity={0.35}
                      strokeDasharray="4 4"
                      className="pointer-events-none"
                    />
                  )}
                  {total > 0 && (
                    <g className={cn("pointer-events-none transition-opacity", dimmed ? "opacity-45" : "opacity-100")}>
                      <g className="chart-point" style={{ animationDelay: `${0.35 + i * 0.07}s` }}>
                        {isActive && (
                          <circle cx={pt.x} cy={pt.y} r={10} fill="var(--brand-blue)" fillOpacity={0.14} />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isActive ? 5.5 : 4}
                          fill="var(--card)"
                          stroke="var(--brand-blue)"
                          strokeWidth={3}
                        />
                      </g>
                    </g>
                  )}
                  {total > 0 && d.count > 0 && (
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      className={cn(
                        "pointer-events-none fill-foreground text-[14px] font-semibold tabular-nums transition-opacity sm:text-xs",
                        dimmed ? "opacity-55" : "opacity-100",
                      )}
                    >
                      {d.count.toLocaleString("th-TH")}
                    </text>
                  )}
                  <text
                    x={pt.x}
                    y={H - 12}
                    textAnchor="middle"
                    className={cn(
                      "pointer-events-none text-[14px] transition-colors sm:text-xs",
                      isActive || (active === null && i === n - 1)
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
