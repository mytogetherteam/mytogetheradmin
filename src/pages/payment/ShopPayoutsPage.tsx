import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminOpsService,
  type ShopDailyPayoutRow,
} from "@/services/adminOpsService";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Landmark,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { handleApiError } from "@/lib/error-utils";

function getBangkokToday(): string {
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function fmtThb(val: number | null | undefined): string {
  const num = Number(val ?? 0);
  return `฿${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function escapeCsv(val: string | number | null | undefined): string {
  const s = String(val ?? "");
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default function ShopPayoutsPage() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState<string>(getBangkokToday);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "PAID">(
    "ALL",
  );
  const [includeZero, setIncludeZero] = useState(false);

  // Mark Paid Dialog state
  const [selectedShop, setSelectedShop] = useState<ShopDailyPayoutRow | null>(
    null,
  );
  const [transferRef, setTransferRef] = useState("");
  const [note, setNote] = useState("");
  const [deductPenalties, setDeductPenalties] = useState(false);
  const [sendTelegramReceipt, setSendTelegramReceipt] = useState(true);

  // Revert Paid Dialog state
  const [revertTarget, setRevertTarget] = useState<ShopDailyPayoutRow | null>(
    null,
  );
  const [revertReason, setRevertReason] = useState("");

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["admin-shop-payouts", date, includeZero],
    queryFn: () => adminOpsService.getDailyPayoutBoard(date, includeZero),
    refetchInterval: 60_000,
  });

  const markPaidMutation = useMutation({
    mutationFn: () => {
      if (!selectedShop) throw new Error("No shop selected");
      return adminOpsService.markShopPayoutPaid({
        shopId: selectedShop.shopId,
        date: data?.date || date,
        transferRef: transferRef.trim() || undefined,
        note: note.trim() || undefined,
        deductUnpaidPenalties: deductPenalties,
        sendTelegramReceipt,
      });
    },
    onSuccess: (res) => {
      const extra: string[] = [];
      if (res.penaltiesResolvedCount > 0) {
        extra.push(
          `${res.penaltiesResolvedCount} penalty cleared (-฿${res.penaltiesDeducted.toFixed(2)})`,
        );
      }
      if (res.telegramSent) {
        extra.push("Telegram receipt sent");
      } else if (sendTelegramReceipt && res.telegramError) {
        extra.push(`Telegram failed: ${res.telegramError}`);
      }
      toast.success(
        `Marked PAID (${fmtThb(res.netPayoutThb)})${extra.length ? ` · ${extra.join(" · ")}` : ""}`,
      );
      setSelectedShop(null);
      setTransferRef("");
      setNote("");
      void queryClient.invalidateQueries({
        queryKey: ["admin-shop-payouts"],
      });
    },
    onError: (err) => handleApiError(err, "Failed to mark shop payout paid"),
  });

  const revertPaidMutation = useMutation({
    mutationFn: () => {
      if (!revertTarget) throw new Error("No shop selected");
      return adminOpsService.revertShopPayoutPaid({
        shopId: revertTarget.shopId,
        date: data?.date || date,
        reason: revertReason.trim() || undefined,
      });
    },
    onSuccess: (res) => {
      toast.success(
        `Reverted ${revertTarget?.shopName ?? `Shop #${res.shopId}`} (${res.date}) back to PENDING`,
      );
      setRevertTarget(null);
      setRevertReason("");
      void queryClient.invalidateQueries({
        queryKey: ["admin-shop-payouts"],
      });
    },
    onError: (err) => handleApiError(err, "Failed to revert payout status"),
  });

  const openMarkPaidModal = (row: ShopDailyPayoutRow) => {
    setSelectedShop(row);
    setTransferRef(row.transferRef ?? "");
    setNote(row.note ?? "");
    setDeductPenalties(row.unpaidPenaltyCount > 0);
    setSendTelegramReceipt(true); // Default ON per admin policy
  };

  const filteredShops = useMemo(() => {
    const list = data?.shops ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((s) => {
      if (statusFilter !== "ALL" && s.payoutStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.shopName.toLowerCase().includes(q) ||
        (s.shopNameMm?.toLowerCase().includes(q) ?? false) ||
        (s.bankInfo?.accountNumber?.toLowerCase().includes(q) ?? false) ||
        String(s.shopId).includes(q)
      );
    });
  }, [data?.shops, search, statusFilter]);

  const handleExportCsv = () => {
    if (!filteredShops.length) {
      toast.info("No shops to export");
      return;
    }
    const headers = [
      "Date",
      "Shop ID",
      "Shop Name",
      "Bank Method",
      "Account Name",
      "Account Number",
      "Delivered Orders",
      "Gross Food Sales (THB)",
      "Shop Discount (THB)",
      "Free Delivery Subsidy (THB)",
      "VAT / Tax (THB)",
      "Priority Boost Tips (THB)",
      "Wait Fee (THB)",
      "Base Net Payout (THB)",
      "Unpaid Penalties (THB)",
      "Penalties Deducted (THB)",
      "Final Paid Amount (THB)",
      "Status",
      "Transfer Ref",
      "Telegram Sent At",
    ];
    const csvRows = [
      headers.map(escapeCsv).join(","),
      ...filteredShops.map((r) =>
        [
          data?.date || date,
          r.shopId,
          r.shopName,
          r.bankInfo?.methodName ?? "",
          r.bankInfo?.accountName ?? "",
          r.bankInfo?.accountNumber ?? "",
          r.deliveredOrderCount,
          r.grossFoodSales.toFixed(2),
          r.shopDiscount.toFixed(2),
          r.freeDeliverySubsidy.toFixed(2),
          r.taxAmount.toFixed(2),
          r.priorityTipFee.toFixed(2),
          r.waitTimeFee.toFixed(2),
          r.baseNetPayoutThb.toFixed(2),
          r.unpaidPenaltyThb.toFixed(2),
          r.penaltiesDeducted.toFixed(2),
          (r.finalPaidAmountThb ?? r.baseNetPayoutThb).toFixed(2),
          r.payoutStatus,
          r.transferRef ?? "",
          r.telegramSentAt ?? "",
        ]
          .map(escapeCsv)
          .join(","),
      ),
    ];

    const blob = new Blob(["\uFEFF" + csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mytogether-shop-payouts-${data?.date || date}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredShops.length} shop payouts to CSV`);
  };

  const copyAccountNumber = (acct: string) => {
    void navigator.clipboard.writeText(acct);
    toast.success(`Copied account: ${acct}`);
  };

  const ue = data?.unitEconomics;
  const summary = data?.summary;
  const computedModalPayable = selectedShop
    ? Math.max(
        0,
        selectedShop.baseNetPayoutThb -
          (deductPenalties ? selectedShop.unpaidPenaltyThb : 0),
      )
    : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Wallet className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-lg font-semibold md:text-2xl">
              Daily Shop Payouts & Platform Margin
            </h1>
            <p className="text-xs text-muted-foreground">
              0% Commission Verified Shop Settlement · Matches Shop App Daily
              Settlement + Auto-Send Telegram Receipt
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-9 w-[160px]"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={isLoading || filteredShops.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Platform Unit Economics & Payout Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
              <span>Net Platform Margin ({data?.date || date})</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <>
                <div
                  className={`text-2xl font-bold ${
                    (ue?.netPlatformMarginThb ?? 0) >= 0
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-red-600"
                  }`}
                >
                  {fmtThb(ue?.netPlatformMarginThb)}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Service {fmtThb(ue?.serviceFeeIncomeThb)} + Tips{" "}
                  {fmtThb(ue?.platformTipIncomeThb)} − Satang{" "}
                  {fmtThb(ue?.bankSatangDiscountThb)}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Verified GMV & Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {fmtThb(ue?.gmvTotalThb)}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {ue?.verifiedCompletedOrders ?? 0} completed orders · Lalamove
                  cost {fmtThb(ue?.lalamoveDeliveryCostEstThb)}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Pending Shop Payouts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                  {fmtThb(summary?.totalPendingPayoutThb)}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {summary?.pendingShopsCount ?? 0} pending ·{" "}
                  {summary?.paidShopsCount ?? 0} paid (
                  {fmtThb(summary?.totalPaidOutThb)})
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-red-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
              <span>Unpaid Rider Wait Penalties</span>
              <ShieldAlert className="h-4 w-4 text-red-500" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold text-red-600">
                  {fmtThb(summary?.totalUnpaidPenaltiesThb)}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Can be auto-deducted inside Mark Paid modal
                </p>
              </>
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
              placeholder="Search shop name or bank account..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(["ALL", "PENDING", "PAID"] as const).map((s) => (
              <Button
                key={s}
                size="sm"
                variant={statusFilter === s ? "default" : "outline"}
                onClick={() => setStatusFilter(s)}
                className="h-9"
              >
                {s === "ALL"
                  ? `All (${data?.shops.length ?? 0})`
                  : s === "PENDING"
                    ? `Pending (${summary?.pendingShopsCount ?? 0})`
                    : `Paid (${summary?.paidShopsCount ?? 0})`}
              </Button>
            ))}
          </div>

          <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={includeZero}
              onChange={(e) => setIncludeZero(e.target.checked)}
            />
            Show 0-order verified shops
          </label>
        </CardContent>
      </Card>

      {/* Payout Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shop</TableHead>
                <TableHead>Payout Bank / QR</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Food Sales</TableHead>
                <TableHead className="text-right">Deductions</TableHead>
                <TableHead className="text-right">VAT / Tax</TableHead>
                <TableHead className="text-right">Unpaid Penalties</TableHead>
                <TableHead className="text-right">Net Payout</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    {[...Array(10)].map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filteredShops.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="text-center py-12 text-muted-foreground"
                  >
                    No verified shop payouts found for {data?.date || date}.
                  </TableCell>
                </TableRow>
              ) : (
                filteredShops.map((row) => {
                  const totalDeductions =
                    row.shopDiscount +
                    row.freeDeliverySubsidy +
                    row.priorityTipFee +
                    row.waitTimeFee;
                  return (
                    <TableRow key={row.shopId}>
                      <TableCell>
                        <div className="font-medium text-sm">
                          {row.shopName}
                        </div>
                        {row.shopNameMm && (
                          <div className="text-xs text-muted-foreground">
                            {row.shopNameMm}
                          </div>
                        )}
                        <div className="mt-1 flex items-center gap-1.5">
                          {row.telegramLinked ? (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-sky-300 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                            >
                              Telegram Linked
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[10px] text-muted-foreground"
                            >
                              No Telegram
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-xs">
                        {row.bankInfo ? (
                          <div className="space-y-0.5">
                            <div className="font-medium flex items-center gap-1">
                              <Landmark className="h-3 w-3 text-muted-foreground" />
                              {row.bankInfo.methodName}
                            </div>
                            {row.bankInfo.accountName && (
                              <div className="text-muted-foreground">
                                {row.bankInfo.accountName}
                              </div>
                            )}
                            {row.bankInfo.accountNumber && (
                              <button
                                type="button"
                                onClick={() =>
                                  copyAccountNumber(row.bankInfo!.accountNumber!)
                                }
                                className="inline-flex items-center gap-1 font-mono text-primary hover:underline"
                                title="Click to copy account number"
                              >
                                {row.bankInfo.accountNumber}
                                <Copy className="h-3 w-3" />
                              </button>
                            )}
                            {row.bankInfo.qrUrl && (
                              <div>
                                <a
                                  href={row.bankInfo.qrUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-sky-600 hover:underline"
                                >
                                  View QR <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-red-500 font-medium">
                            Missing Bank/QR
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="text-right font-medium text-sm">
                        {row.deliveredOrderCount}
                      </TableCell>

                      <TableCell className="text-right text-sm">
                        {fmtThb(row.grossFoodSales)}
                      </TableCell>

                      <TableCell className="text-right text-xs text-muted-foreground">
                        {totalDeductions > 0 ? (
                          <div>
                            <div className="text-red-600 font-medium">
                              -{fmtThb(totalDeductions)}
                            </div>
                            <div className="text-[10px]">
                              {[
                                row.shopDiscount > 0
                                  ? `Disc ${row.shopDiscount}`
                                  : null,
                                row.freeDeliverySubsidy > 0
                                  ? `FreeDeli ${row.freeDeliverySubsidy}`
                                  : null,
                                row.priorityTipFee > 0
                                  ? `Boost ${row.priorityTipFee}`
                                  : null,
                                row.waitTimeFee > 0
                                  ? `Wait ${row.waitTimeFee}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </div>
                          </div>
                        ) : (
                          "—"
                        )}
                      </TableCell>

                      <TableCell className="text-right text-xs text-muted-foreground">
                        {row.taxAmount > 0 ? fmtThb(row.taxAmount) : "—"}
                      </TableCell>

                      <TableCell className="text-right text-xs">
                        {row.unpaidPenaltyCount > 0 ? (
                          <div className="inline-flex flex-col items-end">
                            <span className="font-semibold text-red-600">
                              {fmtThb(row.unpaidPenaltyThb)}
                            </span>
                            <span className="text-[10px] text-red-500">
                              {row.unpaidPenaltyCount} strike
                              {row.unpaidPenaltyCount > 1 ? "s" : ""}
                              {row.isLalamoveDispatchLocked ? " · LOCKED" : ""}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">฿0</span>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="font-bold text-sm text-emerald-700 dark:text-emerald-400">
                          {fmtThb(
                            row.payoutStatus === "PAID" &&
                              row.finalPaidAmountThb != null
                              ? row.finalPaidAmountThb
                              : row.baseNetPayoutThb,
                          )}
                        </div>
                        {row.penaltiesDeducted > 0 && (
                          <div className="text-[10px] text-muted-foreground">
                            (-{fmtThb(row.penaltiesDeducted)} fine)
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        {row.payoutStatus === "PAID" ? (
                          <div className="space-y-0.5">
                            <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              PAID
                            </Badge>
                            {row.transferRef && (
                              <div className="text-[10px] font-mono text-muted-foreground">
                                {row.transferRef}
                              </div>
                            )}
                            {row.telegramSentAt && (
                              <div className="text-[10px] text-sky-600 flex items-center gap-1">
                                <Send className="h-2.5 w-2.5" /> Receipt sent
                              </div>
                            )}
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                          >
                            PENDING
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant={
                              row.payoutStatus === "PAID" ? "outline" : "default"
                            }
                            onClick={() => openMarkPaidModal(row)}
                          >
                            {row.payoutStatus === "PAID"
                              ? "Update / Resend"
                              : "Mark Paid"}
                          </Button>
                          {row.payoutStatus === "PAID" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-amber-700 hover:text-amber-800 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40 px-2"
                              title="Undo Mark Paid (Revert to PENDING)"
                              onClick={() => {
                                setRevertTarget(row);
                                setRevertReason("");
                              }}
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </Button>
                          )}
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

      {/* Mark Paid Modal */}
      <Dialog
        open={Boolean(selectedShop)}
        onOpenChange={(open) => {
          if (!open) setSelectedShop(null);
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Confirm Daily Shop Payout</DialogTitle>
            <DialogDescription>
              {selectedShop?.shopName} · {data?.date || date}
            </DialogDescription>
          </DialogHeader>

          {selectedShop && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg border bg-muted/40 p-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Base Net Payout ({selectedShop.deliveredOrderCount} orders)
                  </span>
                  <span className="font-medium">
                    {fmtThb(selectedShop.baseNetPayoutThb)}
                  </span>
                </div>
                {deductPenalties && selectedShop.unpaidPenaltyThb > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>
                      Deduct Unpaid Penalties ({selectedShop.unpaidPenaltyCount}{" "}
                      strikes)
                    </span>
                    <span className="font-medium">
                      -{fmtThb(selectedShop.unpaidPenaltyThb)}
                    </span>
                  </div>
                )}
                <div className="border-t pt-1.5 flex justify-between font-bold text-base">
                  <span>Final Transfer Amount</span>
                  <span className="text-emerald-600">
                    {fmtThb(computedModalPayable)}
                  </span>
                </div>
              </div>

              {selectedShop.bankInfo && (
                <div className="rounded-md border px-3 py-2 text-xs bg-background">
                  <div className="font-medium">
                    {selectedShop.bankInfo.methodName}
                    {selectedShop.bankInfo.accountName
                      ? ` · ${selectedShop.bankInfo.accountName}`
                      : ""}
                  </div>
                  {selectedShop.bankInfo.accountNumber && (
                    <div className="font-mono text-sm mt-0.5">
                      {selectedShop.bankInfo.accountNumber}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-medium">
                  Bank Transfer Reference (Optional)
                </label>
                <Input
                  placeholder="e.g. KBANK-20261222-001"
                  value={transferRef}
                  onChange={(e) => setTransferRef(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium">
                  Admin Note (Optional)
                </label>
                <Input
                  placeholder="e.g. Transferred via KBiz batch #1"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              {selectedShop.unpaidPenaltyCount > 0 && (
                <label className="flex items-start gap-2.5 rounded-md border border-red-300/60 bg-red-50/60 dark:bg-red-950/20 p-3 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 mt-0.5 accent-red-600"
                    checked={deductPenalties}
                    onChange={(e) => setDeductPenalties(e.target.checked)}
                  />
                  <div>
                    <div className="font-semibold text-red-700 dark:text-red-400">
                      Deduct Unpaid Waiting Penalties (
                      {fmtThb(selectedShop.unpaidPenaltyThb)}) & Auto-Unlock
                      Shop
                    </div>
                    <div className="text-muted-foreground mt-0.5">
                      Marks all {selectedShop.unpaidPenaltyCount} unpaid
                      Lalamove wait penalties as PAID and immediately lifts any
                      3-strike dispatch lock.
                    </div>
                  </div>
                </label>
              )}

              <label className="flex items-start gap-2.5 rounded-md border border-sky-300/60 bg-sky-50/60 dark:bg-sky-950/20 p-3 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 mt-0.5 accent-sky-600"
                  checked={sendTelegramReceipt}
                  disabled={!selectedShop.telegramLinked}
                  onChange={(e) => setSendTelegramReceipt(e.target.checked)}
                />
                <div>
                  <div className="font-semibold text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                    <Send className="h-3.5 w-3.5" />
                    Send Payout Receipt to Shop Telegram
                  </div>
                  <div className="text-muted-foreground mt-0.5">
                    {selectedShop.telegramLinked
                      ? "Automatically sends the itemized Myanmar/English payout receipt to this shop's linked Telegram chat."
                      : "This shop has not linked Telegram yet — receipt cannot be sent."}
                  </div>
                </div>
              </label>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSelectedShop(null)}
              disabled={markPaidMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={() => markPaidMutation.mutate()}
              disabled={markPaidMutation.isPending}
            >
              {markPaidMutation.isPending
                ? "Saving..."
                : `Confirm Paid (${fmtThb(computedModalPayable)})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revert Paid Confirmation Dialog */}
      <Dialog
        open={Boolean(revertTarget)}
        onOpenChange={(open) => {
          if (!open) setRevertTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <RotateCcw className="h-4 w-4" />
              Revert Payout Back to PENDING?
            </DialogTitle>
            <DialogDescription>
              {revertTarget?.shopName} · {data?.date || date}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-sm">
            <p className="text-xs text-muted-foreground">
              Use this only if this shop was mistakenly marked PAID. The payout status will return to{" "}
              <strong>PENDING</strong> and an audit entry will be recorded on the payout ledger.
            </p>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                Reason (Optional — recorded in audit log)
              </label>
              <Input
                placeholder="e.g. Marked wrong shop by mistake"
                value={revertReason}
                onChange={(e) => setRevertReason(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRevertTarget(null)}
              disabled={revertPaidMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => revertPaidMutation.mutate()}
              disabled={revertPaidMutation.isPending}
            >
              {revertPaidMutation.isPending
                ? "Reverting..."
                : "Confirm Revert to PENDING"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
