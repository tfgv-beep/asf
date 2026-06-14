import { useState } from "react";
import { useGetSalesReport, useGetLeadsReport, useGetTopPerformers } from "@workspace/api-client-react";
import { format, subDays } from "date-fns";
import { DateRange } from "react-day-picker";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { CalendarIcon, TrendingUp, Download, FileDown } from "lucide-react";
import { cn } from "@/lib/utils";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell
} from "recharts";

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

function downloadCsv(rows: string[][], filename: string) {
  const csvContent = rows
    .map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportsPage() {
  const [date, setDate] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const fromDate = date?.from ? format(date.from, "yyyy-MM-dd") : undefined;
  const toDate = date?.to ? format(date.to, "yyyy-MM-dd") : undefined;

  const { data: salesReport, isLoading: isSalesLoading } = useGetSalesReport({ from: fromDate, to: toDate });
  const { data: leadsReport, isLoading: isLeadsLoading } = useGetLeadsReport({ from: fromDate, to: toDate });

  function exportSalesReport() {
    if (!salesReport?.byUser) return;
    const rangeLabel = `${fromDate ?? "start"}_to_${toDate ?? "end"}`;
    const rows: string[][] = [
      ["Team Member", "Total Leads", "Won", "Lost", "In Progress", "Conversion Rate (%)"],
      ...salesReport.byUser.map((p) => [
        p.userName,
        String(p.total ?? 0),
        String(p.won ?? 0),
        String(p.lost ?? 0),
        String(p.inProgress ?? 0),
        ((p.total ?? 0) > 0 ? (((p.won ?? 0) / (p.total ?? 1)) * 100).toFixed(1) : "0.0"),
      ]),
    ];
    downloadCsv(rows, `sales-report-${rangeLabel}.csv`);
  }

  function exportLeadsReport() {
    if (!leadsReport) return;
    const rangeLabel = `${fromDate ?? "start"}_to_${toDate ?? "end"}`;
    const sourceRows: string[][] = [
      ["Source", "Count"],
      ...(leadsReport.bySource ?? []).map((s) => [s.source, String(s.count)]),
    ];
    const statusRows: string[][] = [
      [],
      ["Status", "Count"],
      ...(leadsReport.byStatus ?? []).map((s) => [s.status, String(s.count)]),
    ];
    downloadCsv([...sourceRows, ...statusRows], `leads-report-${rangeLabel}.csv`);
  }

  function exportFullReport() {
    const rangeLabel = `${fromDate ?? "start"}_to_${toDate ?? "end"}`;
    const rows: string[][] = [
      [`PropOS CRM — Full Report (${fromDate} → ${toDate})`],
      [],
      ["=== SALES PERFORMANCE ==="],
      ["Team Member", "Total", "Won", "Lost", "In Progress", "Conv. Rate (%)"],
      ...(salesReport?.byUser ?? []).map((p) => [
        p.userName,
        String(p.total ?? 0),
        String(p.won ?? 0),
        String(p.lost ?? 0),
        String(p.inProgress ?? 0),
        ((p.total ?? 0) > 0 ? (((p.won ?? 0) / (p.total ?? 1)) * 100).toFixed(1) : "0.0"),
      ]),
      [],
      ["=== LEAD SOURCES ==="],
      ["Source", "Count"],
      ...(leadsReport?.bySource ?? []).map((s) => [s.source, String(s.count)]),
      [],
      ["=== LEAD STATUSES ==="],
      ["Status", "Count"],
      ...(leadsReport?.byStatus ?? []).map((s) => [s.status, String(s.count)]),
    ];
    downloadCsv(rows, `full-report-${rangeLabel}.csv`);
  }

  const sortedPerformers = [...(salesReport?.byUser ?? [])]
    .sort((a, b) => ((b.won ?? 0) / Math.max(b.total ?? 0, 1)) - ((a.won ?? 0) / Math.max(a.total ?? 0, 1)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Reports & Analytics</h2>
          <p className="text-muted-foreground">Comprehensive insights into your business performance.</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn("w-[260px] justify-start text-left font-normal", !date && "text-muted-foreground")}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date?.from ? (
                  date.to ? (
                    <>{format(date.from, "LLL dd, y")} – {format(date.to, "LLL dd, y")}</>
                  ) : format(date.from, "LLL dd, y")
                ) : <span>Pick a date range</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={date?.from}
                selected={date}
                onSelect={setDate}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>

          <Button
            variant="outline"
            onClick={exportFullReport}
            disabled={isSalesLoading || isLeadsLoading}
          >
            <FileDown className="mr-2 h-4 w-4" />
            Export All
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sales Performance Bar Chart */}
        <Card className="col-span-1">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>Sales Performance</CardTitle>
              <CardDescription>Leads won vs lost by team member</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={exportSalesReport}
              disabled={isSalesLoading || !salesReport?.byUser?.length}
              className="h-8 px-2 text-muted-foreground hover:text-foreground"
            >
              <Download className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="h-[350px]">
            {isSalesLoading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesReport?.byUser} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="userName" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))' }}
                  />
                  <Legend />
                  <Bar dataKey="won" name="Won" stackId="a" fill="hsl(var(--chart-3))" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="lost" name="Lost" stackId="a" fill="hsl(var(--chart-5))" />
                  <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Lead Sources Pie Chart */}
        <Card className="col-span-1">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>Lead Sources</CardTitle>
              <CardDescription>Distribution of lead origins</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={exportLeadsReport}
              disabled={isLeadsLoading || !leadsReport?.bySource?.length}
              className="h-8 px-2 text-muted-foreground hover:text-foreground"
            >
              <Download className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="h-[350px]">
            {isLeadsLoading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={leadsReport?.bySource}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={120}
                    paddingAngle={2}
                    dataKey="count"
                    nameKey="source"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {leadsReport?.bySource.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value} leads`, 'Count']}
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Lead Status Breakdown */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle>Lead Status Breakdown</CardTitle>
            <CardDescription>Distribution of leads by current status</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="h-[280px]">
          {isLeadsLoading ? (
            <Skeleton className="h-full w-full" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadsReport?.byStatus} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="status" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={false} tickLine={false} width={90} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))' }}
                />
                <Bar dataKey="count" name="Leads" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Top Performers Table */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle>Top Performers</CardTitle>
            <CardDescription>Team members ranked by conversion rate</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={exportSalesReport}
            disabled={isSalesLoading || !salesReport?.byUser?.length}
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Team Member</TableHead>
                <TableHead className="text-right">Total Leads</TableHead>
                <TableHead className="text-right">Won</TableHead>
                <TableHead className="text-right">Lost</TableHead>
                <TableHead className="text-right">In Progress</TableHead>
                <TableHead className="text-right">Conversion Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isSalesLoading ? (
                <TableRow>
                  <TableCell colSpan={7}><Skeleton className="h-10 w-full" /></TableCell>
                </TableRow>
              ) : sortedPerformers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No data available for the selected period.
                  </TableCell>
                </TableRow>
              ) : (
                sortedPerformers.map((perf, idx) => {
                  const rate = (perf.total ?? 0) > 0
                    ? (((perf.won ?? 0) / (perf.total ?? 1)) * 100).toFixed(1)
                    : "0.0";
                  return (
                    <TableRow key={perf.userId}>
                      <TableCell className="text-muted-foreground font-medium">#{idx + 1}</TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <UserAvatar name={perf.userName} />
                          {perf.userName}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{perf.total ?? 0}</TableCell>
                      <TableCell className="text-right text-green-600 dark:text-green-500 font-medium">{perf.won ?? 0}</TableCell>
                      <TableCell className="text-right text-red-600 dark:text-red-500">{perf.lost ?? 0}</TableCell>
                      <TableCell className="text-right text-amber-600 dark:text-amber-500">{perf.inProgress ?? 0}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-green-500 rounded-full"
                              style={{ width: `${Math.min(parseFloat(rate), 100)}%` }}
                            />
                          </div>
                          <span className="font-bold w-12 text-right">{rate}%</span>
                          <TrendingUp className="h-3 w-3 text-muted-foreground" />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
