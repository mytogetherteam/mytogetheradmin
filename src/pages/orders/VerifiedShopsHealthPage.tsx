import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminOpsService } from "@/services/adminOpsService";
import { deliveryRangeService } from "@/services/deliveryRangeService";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  MapPin,
  Phone,
  PlayCircle,
  Power,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Store,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { handleApiError } from "@/lib/error-utils";

function CheckChip({ ok, label }: { ok: boolean; label?: string }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
      <CheckCircle2 className="h-3.5 w-3.5" />
      {label ?? "OK"}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
      <XCircle className="h-3.5 w-3.5" />
      {label ?? "Missing"}
    </span>
  );
}

export default function VerifiedShopsHealthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [issuesOnly, setIssuesOnly] = useState(false);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["verified-shops-health"],
    queryFn: () => adminOpsService.getVerifiedShopsHealth(),
    refetchInterval: 45_000,
  });

  const { data: demoMode, refetch: refetchDemoMode } = useQuery({
    queryKey: ["verified-shop-demo-mode"],
    queryFn: () => deliveryRangeService.getDemoMode(),
    refetchInterval: 30_000,
  });

  const demoModeMutation = useMutation({
    mutationFn: (enabled: boolean) =>
      deliveryRangeService.updateDemoMode(enabled),
    onSuccess: (res) => {
      toast.success(
        res.enabled
          ? "Verified Shop Demo Mode turned ON (User & Shop apps)."
          : "Verified Shop Demo Mode turned OFF.",
      );
      void queryClient.invalidateQueries({
        queryKey: ["verified-shop-demo-mode"],
      });
    },
    onError: (err) => handleApiError(err, "Failed to update Demo Mode"),
  });

  const reopenMutation = useMutation({
    mutationFn: (shopId: number) => adminOpsService.reopenVerifiedShop(shopId),
    onSuccess: (res) => {
      toast.success(`Re-opened "${res.shopName}" for orders & delivery.`);
      void queryClient.invalidateQueries({
        queryKey: ["verified-shops-health"],
      });
    },
    onError: (err) => handleApiError(err, "Failed to re-open shop"),
  });

  const filtered = useMemo(() => {
    const list = data?.shops ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((s) => {
      if (issuesOnly && s.healthStatus === "READY") return false;
      if (!q) return true;
      return (
        s.shopName.toLowerCase().includes(q) ||
        (s.shopNameMm?.toLowerCase().includes(q) ?? false) ||
        (s.phone?.toLowerCase().includes(q) ?? false) ||
        String(s.shopId).includes(q)
      );
    });
  }, [data?.shops, search, issuesOnly]);

  const summary = data?.summary;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-lg font-semibold md:text-2xl">
              Verified Shops Readiness & Live Health
            </h1>
            <p className="text-xs text-muted-foreground">
              Audit GPS, Thai Phone, Payout Bank, Telegram Link, Open/Paused
              State, and Lalamove 3-Strike Locks across all Verified Shops
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void refetch();
            void refetchDemoMode();
          }}
          disabled={isFetching}
        >
          <RefreshCw
            className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      {/* Verified Shop Demo Order Flow Toggle */}
      <Card
        className={
          demoMode?.enabled
            ? "border-primary/40 bg-primary/5"
            : "border-border"
        }
      >
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-start gap-3">
            <div
              className={`rounded-xl p-2.5 ${
                demoMode?.enabled
                  ? "bg-primary/15 text-primary"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <PlayCircle className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-sm">
                  Verified Shop Demo Order Flow
                </span>
                <Badge
                  variant={demoMode?.enabled ? "default" : "secondary"}
                  className={
                    demoMode?.enabled ? "bg-emerald-600 hover:bg-emerald-600" : ""
                  }
                >
                  {demoMode?.enabled ? "DEMO MODE ON" : "DEMO MODE OFF"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
                When ON, Verified Shop detail pages in both{" "}
                <strong>MyTogether User App</strong> and{" "}
                <strong>MyShop App</strong> show an interactive demo order flow
                (Dynamic QR Payment → Auto-Verified → Rider Search → Live Map
                Pickup &amp; Delivery → Proof of Delivery). Zero real orders,
                charges, or Lalamove dispatches are created.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-muted-foreground">
              {demoMode?.enabled ? "Enabled" : "Disabled"}
            </span>
            <Switch
              checked={Boolean(demoMode?.enabled)}
              disabled={demoModeMutation.isPending}
              onCheckedChange={(checked) => demoModeMutation.mutate(checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">
              Total Verified
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {isLoading ? <Skeleton className="h-7 w-12" /> : summary?.totalVerified ?? 0}
          </CardContent>
        </Card>

        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-emerald-700 dark:text-emerald-400">
              100% Ready
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {isLoading ? <Skeleton className="h-7 w-12" /> : summary?.readyCount ?? 0}
          </CardContent>
        </Card>

        <Card className="border-red-500/30 bg-red-500/5">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-red-700 dark:text-red-400">
              Critical Issues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {isLoading ? <Skeleton className="h-7 w-12" /> : summary?.criticalCount ?? 0}
            </div>
            <p className="text-[10px] text-muted-foreground">
              GPS {summary?.missingGpsCount ?? 0} · Phone {summary?.missingPhoneCount ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-amber-700 dark:text-amber-400">
              Closed / Paused
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-amber-700 dark:text-amber-400">
            {isLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              summary?.autoPausedOrClosedCount ?? 0
            )}
          </CardContent>
        </Card>

        <Card className="border-red-500/20">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground flex items-center gap-1">
              <Lock className="h-3.5 w-3.5 text-red-500" /> Lalamove Locked
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-red-600">
            {isLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              summary?.lalamoveLockedCount ?? 0
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-2.5" />
            <Input
              placeholder="Search verified shop name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>

          <Button
            size="sm"
            variant={issuesOnly ? "destructive" : "outline"}
            onClick={() => setIssuesOnly((v) => !v)}
            className="h-9"
          >
            <AlertTriangle className="h-4 w-4 mr-1.5" />
            Issues Only (
            {(summary?.criticalCount ?? 0) + (summary?.warningCount ?? 0)})
          </Button>

          <div className="ml-auto flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span>Missing Bank: {summary?.missingBankCount ?? 0}</span>
            <span>·</span>
            <span>No Telegram: {summary?.missingTelegramCount ?? 0}</span>
          </div>
        </CardContent>
      </Card>

      {/* Matrix Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shop</TableHead>
                <TableHead>Health</TableHead>
                <TableHead>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> GPS
                  </span>
                </TableHead>
                <TableHead>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> Thai Phone
                  </span>
                </TableHead>
                <TableHead>
                  <span className="inline-flex items-center gap-1">
                    <Wallet className="h-3.5 w-3.5" /> Payout Bank
                  </span>
                </TableHead>
                <TableHead>
                  <span className="inline-flex items-center gap-1">
                    <Send className="h-3.5 w-3.5" /> Telegram
                  </span>
                </TableHead>
                <TableHead>Store Status</TableHead>
                <TableHead>Lalamove Strikes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(6)].map((_, i) => (
                  <TableRow key={i}>
                    {[...Array(9)].map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="text-center py-12 text-muted-foreground"
                  >
                    <Store className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    No verified shops match your filter.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((shop) => {
                  const needsReopen =
                    !shop.isOpen ||
                    !shop.deliveryEnabled ||
                    shop.isKitchenPaused ||
                    !shop.isActive ||
                    shop.adminDisabled;

                  return (
                    <TableRow
                      key={shop.shopId}
                      className={
                        shop.healthStatus === "CRITICAL"
                          ? "bg-red-500/5"
                          : shop.healthStatus === "WARNING"
                            ? "bg-amber-500/5"
                            : ""
                      }
                    >
                      <TableCell>
                        <div className="font-medium text-sm">
                          {shop.shopName}
                        </div>
                        {shop.shopNameMm && (
                          <div className="text-xs text-muted-foreground">
                            {shop.shopNameMm}
                          </div>
                        )}
                        <div className="text-[10px] text-muted-foreground">
                          ID #{shop.shopId}
                        </div>
                      </TableCell>

                      <TableCell>
                        {shop.healthStatus === "READY" ? (
                          <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white">
                            READY
                          </Badge>
                        ) : shop.healthStatus === "CRITICAL" ? (
                          <Badge variant="destructive">CRITICAL</Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-amber-400 bg-amber-50 text-amber-800"
                          >
                            WARNING
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell>
                        <CheckChip
                          ok={shop.gpsValid}
                          label={shop.gpsValid ? "Valid" : "Invalid"}
                        />
                      </TableCell>

                      <TableCell>
                        <CheckChip
                          ok={shop.thaiPhoneValid}
                          label={shop.phone || "Missing"}
                        />
                      </TableCell>

                      <TableCell>
                        <CheckChip
                          ok={shop.hasPayoutBank}
                          label={
                            shop.hasPayoutBank
                              ? shop.payoutBankLabel || "Linked"
                              : "Missing"
                          }
                        />
                      </TableCell>

                      <TableCell>
                        <CheckChip
                          ok={shop.telegramLinked}
                          label={
                            shop.telegramLinked
                              ? shop.telegramUsername
                                ? `@${shop.telegramUsername}`
                                : "Linked"
                              : "Not Linked"
                          }
                        />
                      </TableCell>

                      <TableCell className="text-xs">
                        {shop.adminDisabled || !shop.isActive ? (
                          <Badge variant="destructive">Disabled</Badge>
                        ) : shop.isKitchenPaused ? (
                          <div>
                            <Badge
                              variant="outline"
                              className="border-amber-400 bg-amber-50 text-amber-800"
                            >
                              Kitchen Paused
                            </Badge>
                            {shop.pauseReason && (
                              <div className="text-[10px] text-muted-foreground mt-0.5">
                                {shop.pauseReason}
                              </div>
                            )}
                          </div>
                        ) : !shop.isOpen ? (
                          <Badge
                            variant="outline"
                            className="border-amber-400 bg-amber-50 text-amber-800"
                          >
                            Closed
                          </Badge>
                        ) : !shop.deliveryEnabled ? (
                          <Badge
                            variant="outline"
                            className="border-amber-400 text-amber-800"
                          >
                            Delivery Off
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-emerald-400 bg-emerald-50 text-emerald-700"
                          >
                            Open · Active
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-xs">
                        {shop.isLalamoveDispatchLocked ? (
                          <div className="text-red-600 font-semibold flex items-center gap-1">
                            <Lock className="h-3.5 w-3.5" />
                            LOCKED ({shop.unpaidStrikesCount}/
                            {shop.maxUnpaidPenaltyStrikes} · ฿
                            {shop.unpaidFineTotalThb})
                          </div>
                        ) : shop.unpaidStrikesCount > 0 ? (
                          <span className="text-amber-700 font-medium">
                            {shop.unpaidStrikesCount}/
                            {shop.maxUnpaidPenaltyStrikes} strikes (฿
                            {shop.unpaidFineTotalThb})
                          </span>
                        ) : (
                          <span className="text-muted-foreground">
                            0 / {shop.maxUnpaidPenaltyStrikes}
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          {needsReopen && (
                            <Button
                              size="sm"
                              variant="default"
                              className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                              disabled={reopenMutation.isPending}
                              onClick={() =>
                                reopenMutation.mutate(shop.shopId)
                              }
                            >
                              <Power className="h-3 w-3 mr-1" />
                              Re-Open
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() =>
                              navigate(`/shops/manage?search=${encodeURIComponent(shop.shopName)}`)
                            }
                          >
                            Manage
                          </Button>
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
