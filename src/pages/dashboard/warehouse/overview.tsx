import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Cpu,
  Lock,
  Unlock,
  PackageSearch,
  RefreshCw,
  Scale,
  ShieldCheck,
  Timer,
  Truck,
} from "lucide-react";
import {
  useGetInventoryNodes,
  useGetInventoryReport,
  useGetStockBalances,
  useGetWarehouseLowStock,
} from "@/lib/react-query/warehouse-query";
import {
  asBalances,
  asNodeList,
  asReport,
  boxCode,
  fmtNumber,
  fmtWeight,
  productLabel,
  productSku,
} from "@/components/warehouse/warehouse-helpers";
import type { InventoryNode } from "@/lib/axios/warehouse-API";

const KpiCard = ({
  title,
  value,
  hint,
  icon: Icon,
  tone = "default",
  loading,
}: {
  title: string;
  value: string | number;
  hint?: string;
  icon: typeof Boxes;
  tone?: "default" | "warning" | "danger" | "success";
  loading?: boolean;
}) => {
  const toneClass = {
    default: "bg-muted text-foreground",
    warning: "bg-amber-50 text-amber-700",
    danger: "bg-red-50 text-red-700",
    success: "bg-emerald-50 text-emerald-700",
  }[tone];

  return (
    <Card>
      <CardContent className="flex items-start justify-between p-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-bold">{value}</p>
          )}
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={`rounded-lg p-2 ${toneClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
};

const WarehouseOverview = () => {
  const { data: nodesRaw, isLoading: nodesLoading, refetch: refetchNodes, isRefetching } = useGetInventoryNodes({
    includeInactive: false,
  });
  const { data: balancesRaw, isLoading: balancesLoading } = useGetStockBalances({ page: 1, limit: 1 });
  const { data: lowStockRaw, isLoading: lowStockLoading } = useGetWarehouseLowStock({ threshold: 5, limit: 10 });
  const { data: reportRaw } = useGetInventoryReport();

  const nodes = useMemo(() => asNodeList(nodesRaw) as InventoryNode[], [nodesRaw]);
  const balances = useMemo(() => asBalances(balancesRaw), [balancesRaw]);
  const lowStock = useMemo(() => asBalances(lowStockRaw), [lowStockRaw]);
  const report = useMemo(() => asReport(reportRaw), [reportRaw]);
  const pagination = (balancesRaw as any)?.data?.data?.pagination ?? (balancesRaw as any)?.data?.pagination ?? {};

  const boxes = useMemo(() => nodes.filter((node) => node.type === "BOX"), [nodes]);
  const openBoxes = boxes.filter((node) => (node.auditState ?? "OPEN") === "OPEN");
  const sealedBoxes = boxes.filter((node) => node.auditState === "SEALED");
  const lockedBoxes = boxes.filter((node) => node.auditState === "LOCKED");

  const pieces =
    report?.totalPieces ??
    report?.pieces ??
    report?.quantity ??
    pagination?.total ??
    balances.reduce((sum, balance) => sum + Number(balance.quantity || 0), 0);
  const netWeight =
    report?.totalNetWeight ??
    report?.netWeight ??
    report?.totalWeight ??
    balances.reduce((sum, balance) => sum + Number(balance.totalNetWeight || 0), 0);

  const pendingTransfers = report?.pendingTransfers ?? report?.transfersPending ?? 0;
  const overdueGatePasses = report?.overdueGatePasses ?? report?.overdueRgps ?? 0;
  const auditsDue = report?.auditsDueToday ?? report?.auditsDue ?? openBoxes.length;
  const offlineDevices = report?.hardwareOffline ?? report?.offlineDevices ?? 0;

  const attentionRows = useMemo(() => {
    const rows: Array<{ key: string; title: string; detail: string; href: string; tone: "danger" | "warning" }> = [];
    lockedBoxes.forEach((box) => {
      rows.push({
        key: `locked-${box._id}`,
        title: `${boxCode(box)} is locked`,
        detail: box.lock?.reason || "Audit discrepancy requires resolution",
        href: `/dashboard/warehouse/boxes/${box._id}`,
        tone: "danger",
      });
    });
    lowStock.slice(0, 8).forEach((balance) => {
      rows.push({
        key: `low-${balance._id}`,
        title: `${productLabel(balance.product)} is low`,
        detail: `${productSku(balance.product)} · ${fmtNumber(balance.quantity)} remaining`,
        href: `/dashboard/warehouse/boxes`,
        tone: "warning",
      });
    });
    if (Number(overdueGatePasses) > 0) {
      rows.push({
        key: "overdue-rgp",
        title: `${overdueGatePasses} overdue gate pass${Number(overdueGatePasses) === 1 ? "" : "es"}`,
        detail: "Escalation is required",
        href: "/dashboard/warehouse/movements",
        tone: "danger",
      });
    }
    if (Number(offlineDevices) > 0) {
      rows.push({
        key: "offline-devices",
        title: `${offlineDevices} hardware device${Number(offlineDevices) === 1 ? "" : "s"} offline`,
        detail: "Scale and reader availability is degraded",
        href: "/dashboard/warehouse",
        tone: "warning",
      });
    }
    return rows;
  }, [lockedBoxes, lowStock, overdueGatePasses, offlineDevices]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold">
            <PackageSearch className="h-7 w-7" /> Warehouse Overview
          </h1>
          <p className="mt-1 text-muted-foreground">One glance at stock health across boxes, weights and the ledger.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetchNodes()} disabled={isRefetching}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" asChild>
            <Link to="/dashboard/warehouse/boxes">
              View boxes <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Total boxes" value={fmtNumber(boxes.length)} icon={Boxes} loading={nodesLoading} />
        <KpiCard title="Open boxes" value={fmtNumber(openBoxes.length)} icon={Unlock} tone="warning" loading={nodesLoading} />
        <KpiCard title="Sealed boxes" value={fmtNumber(sealedBoxes.length)} icon={ShieldCheck} tone="success" loading={nodesLoading} />
        <KpiCard title="Locked boxes" value={fmtNumber(lockedBoxes.length)} icon={Lock} tone={lockedBoxes.length ? "danger" : "default"} loading={nodesLoading} />
        <KpiCard title="Pieces in stock" value={fmtNumber(pieces)} icon={PackageSearch} loading={balancesLoading} />
        <KpiCard title="Total net weight" value={fmtWeight(netWeight)} icon={Scale} loading={balancesLoading} />
        <KpiCard title="Pending transfers" value={fmtNumber(pendingTransfers)} icon={Truck} tone={Number(pendingTransfers) ? "warning" : "default"} />
        <KpiCard title="Overdue gate passes" value={fmtNumber(overdueGatePasses)} icon={Timer} tone={Number(overdueGatePasses) ? "danger" : "default"} />
        <KpiCard title="Audits due today" value={fmtNumber(auditsDue)} icon={ShieldCheck} tone={Number(auditsDue) ? "warning" : "default"} />
        <KpiCard title="Hardware offline" value={fmtNumber(offlineDevices)} icon={Cpu} tone={Number(offlineDevices) ? "danger" : "default"} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5 text-amber-500" /> Needs attention
              </CardTitle>
              <CardDescription>Locked boxes, low stock and overdue operations.</CardDescription>
            </div>
            <Badge variant={attentionRows.length ? "destructive" : "secondary"}>{attentionRows.length} items</Badge>
          </CardHeader>
          <CardContent>
            {lowStockLoading && attentionRows.length === 0 ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            ) : attentionRows.length === 0 ? (
              <div className="py-10 text-center">
                <ShieldCheck className="mx-auto h-10 w-10 text-emerald-500" />
                <p className="mt-2 font-medium">Nothing needs attention</p>
                <p className="text-sm text-muted-foreground">No locked boxes or low-stock balances.</p>
              </div>
            ) : (
              <div className="divide-y">
                {attentionRows.map((row) => (
                  <Link key={row.key} to={row.href} className="flex items-center justify-between gap-3 py-3 hover:bg-muted/40">
                    <div className="flex items-start gap-3">
                      <span className={`mt-1 h-2 w-2 rounded-full ${row.tone === "danger" ? "bg-red-500" : "bg-amber-500"}`} />
                      <div>
                        <p className="text-sm font-medium">{row.title}</p>
                        <p className="text-xs text-muted-foreground">{row.detail}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick actions</CardTitle>
            <CardDescription>Jump into the most common warehouse tasks.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button className="w-full justify-between" variant="outline" asChild>
              <Link to="/dashboard/warehouse/tree">
                Browse warehouse tree <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button className="w-full justify-between" variant="outline" asChild>
              <Link to="/dashboard/warehouse/boxes">
                Create / manage boxes <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button className="w-full justify-between" variant="outline" asChild>
              <Link to="/dashboard/warehouse/movements">
                Open movement ledger <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button className="w-full justify-between" variant="outline" asChild>
              <Link to="/dashboard/analytics/inventory">
                Stock analytics <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default WarehouseOverview;
