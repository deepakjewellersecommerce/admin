import { useMemo, useState } from "react";
import { Download, FileClock, Loader2, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DeviceTestRunFilters } from "@/lib/axios/hardware-API";
import { useHardwareDevices, useHardwareTestRuns } from "@/lib/react-query/hardware-query";
import {
  deviceLabel,
  downloadCsv,
  fmtDateTime,
  testResultLabel,
  testResultVariant,
} from "./hardware-helpers";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

const operatorLabel = (run: any): string => {
  const operator = run.operator;
  if (!operator) return "—";
  if (typeof operator === "string") return operator;
  return operator.name || operator.email || operator._id || "—";
};

const scheduleLabel = (run: any): string => {
  const device = run.device;
  if (!device) return "—";
  if (typeof device === "string") return device;
  return device.name || device.model || device.serial || device._id || "—";
};

export function TestHistoryTable() {
  const [device, setDevice] = useState("");
  const [type, setType] = useState("");
  const [result, setResult] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const limit = 25;

  const devicesQuery = useHardwareDevices({ includeInactive: true });
  const devices = devicesQuery.data ?? [];

  const filters: DeviceTestRunFilters = useMemo(
    () => ({
      device: device || undefined,
      type: type || undefined,
      result: result || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      page,
      limit,
    }),
    [device, type, result, startDate, endDate, page]
  );

  const runsQuery = useHardwareTestRuns(filters);
  const runs = runsQuery.data ?? [];
  const pagination: any = (runsQuery as any)?.data?.pagination ?? {};

  const resetFilters = () => {
    setDevice("");
    setType("");
    setResult("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const exportCsv = () => {
    downloadCsv(
      `hardware-test-history-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Date",
        "Device",
        "Test type",
        "Result",
        "Delta (mg)",
        "Tolerance (mg)",
        "Operator",
        "Error",
      ],
      runs.map((run) => [
        fmtDateTime(run.finishedAt ?? run.startedAt ?? run.createdAt),
        scheduleLabel(run),
        run.testType ?? "",
        testResultLabel(run.result, run.passed),
        run.deltaMg ?? "",
        run.toleranceMg ?? "",
        operatorLabel(run),
        run.error ?? "",
      ])
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <FileClock className="h-5 w-5" />
            Test history
          </CardTitle>
          <CardDescription>
            Every diagnostic run is stored. Filter by device, type, result and date,
            then export.
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => runsQuery.refetch()} disabled={runsQuery.isFetching}>
            {runsQuery.isFetching ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Refresh
          </Button>
          <Button variant="outline" onClick={exportCsv} disabled={runs.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select className={selectClass} value={device} onChange={(event) => { setDevice(event.target.value); setPage(1); }}>
            <option value="">All devices</option>
            {devices.map((item) => (
              <option key={item._id} value={item._id}>
                {deviceLabel(item)}
              </option>
            ))}
          </select>
          <select className={selectClass} value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}>
            <option value="">All test types</option>
            <option value="SCALE_ACCURACY">Scale accuracy</option>
            <option value="SCALE_STABILITY">Scale stability</option>
            <option value="RFID_READ">RFID read</option>
            <option value="RFID_KNOWN_TAG">RFID known tag</option>
            <option value="COUNTER_PAD_SCAN">Counter pad scan</option>
            <option value="COUNTER_PAD_HOLD">Counter pad hold</option>
            <option value="COUNTER_PAD_EXTEND">Counter pad extend</option>
            <option value="COUNTER_PAD_RELEASE">Counter pad release</option>
            <option value="GENERIC">Generic</option>
          </select>
          <select className={selectClass} value={result} onChange={(event) => { setResult(event.target.value); setPage(1); }}>
            <option value="">All results</option>
            <option value="PASS">Pass</option>
            <option value="FAIL">Fail</option>
            <option value="ERROR">Error</option>
            <option value="PENDING">Pending</option>
          </select>
          <Input type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); setPage(1); }} />
          <Input type="date" value={endDate} onChange={(event) => { setEndDate(event.target.value); setPage(1); }} />
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {runs.length} row{runs.length === 1 ? "" : "s"}
            {pagination?.total != null ? ` of ${pagination.total}` : ""}
          </p>
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Clear filters
          </Button>
        </div>

        {runsQuery.isLoading ? (
          <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading test history…
          </div>
        ) : runs.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {device ? "No diagnostic runs match these filters." : "Select a device to view its test runs."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Device</TableHead>
                <TableHead>Test</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Delta</TableHead>
                <TableHead>Operator</TableHead>
                <TableHead>Error</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runs.map((run) => (
                <TableRow key={run._id}>
                  <TableCell className="whitespace-nowrap text-sm">
                    {fmtDateTime(run.finishedAt ?? run.startedAt ?? run.createdAt)}
                  </TableCell>
                  <TableCell className="text-sm">{scheduleLabel(run)}</TableCell>
                  <TableCell className="text-sm">{run.testType || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={testResultVariant(run.result, run.passed)}>
                      {testResultLabel(run.result, run.passed)}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {run.deltaMg != null
                      ? `${run.deltaMg} mg${run.toleranceMg != null ? ` / ±${run.toleranceMg}` : ""}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-sm">{operatorLabel(run)}</TableCell>
                  <TableCell className="max-w-[220px] truncate text-xs text-red-600" title={run.error ?? undefined}>
                    {run.error || "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {(pagination?.totalPages ?? 1) > 1 && (
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
            >
              Previous
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((current) => current + 1)}
              disabled={page >= (pagination.totalPages ?? page)}
            >
              Next
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default TestHistoryTable;
