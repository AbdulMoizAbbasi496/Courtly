import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { PageHeading } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getReports } from "@/lib/data/admin";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Reports />
    </Suspense>
  );
}

type Row = { label: string; bookings: number; revenue: number };

async function Reports() {
  await requireSession(["admin"], "/admin/reports");
  const r = await getReports();
  return (
    <div className="flex flex-col gap-8">
      <PageHeading title="Reports (last 30 days)" />
      <ReportTable title="By sport" rows={r.bySport} />
      <ReportTable title="By city" rows={r.byCity} />
      <ReportTable title="Top 10 venues by revenue" rows={r.topVenues} />
    </div>
  );
}

/** Table with an inline bar so the share of bookings reads at a glance. */
function ReportTable({ title, rows }: { title: string; rows: Row[] }) {
  const max = Math.max(1, ...rows.map((x) => x.bookings));
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="overflow-x-auto rounded-lg border border-zinc-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-zinc-600">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Bookings</th>
              <th className="p-3 text-right">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="p-3 font-medium">{row.label}</td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 rounded bg-brand" style={{ width: `${(row.bookings / max) * 160}px` }} aria-hidden />
                    {row.bookings.toLocaleString()}
                  </div>
                </td>
                <td className="p-3 text-right tabular-nums">{formatPrice(row.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
