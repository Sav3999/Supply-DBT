import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MonthlyLoanCount } from "@/server/reports";

export function LoanTrendChart({ data }: { data: MonthlyLoanCount[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const months = data.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>คำขอยืมย้อนหลัง {months} เดือน</CardTitle>
        <CardDescription>
          จำนวนคำขอยืมที่ส่งเข้ามาในแต่ละเดือน · รวม {total.toLocaleString("th-TH")} รายการ
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className="flex h-56 items-stretch gap-2 sm:gap-4"
          role="img"
          aria-label={`กราฟแท่งจำนวนคำขอยืมย้อนหลัง ${months} เดือน`}
        >
          {data.map((d) => {
            const pct = d.count === 0 ? 0 : Math.max(4, (d.count / max) * 100);
            return (
              <div
                key={d.key}
                className="flex min-w-0 flex-1 flex-col items-center gap-1"
                title={`${d.fullLabel}: ${d.count.toLocaleString("th-TH")} รายการ`}
              >
                <span className="text-xs font-medium tabular-nums">{d.count.toLocaleString("th-TH")}</span>
                <div className="flex w-full flex-1 items-end overflow-hidden rounded-sm bg-muted/60">
                  {d.count > 0 && (
                    <div className="w-full rounded-t-md bg-chart-1" style={{ height: `${pct}%` }} />
                  )}
                </div>
                <span className="truncate text-xs text-muted-foreground">{d.shortLabel}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
