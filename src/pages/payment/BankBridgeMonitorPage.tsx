import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  BatteryMedium,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Link2,
  Moon,
  PauseCircle,
  Power,
  RefreshCw,
  Send,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Wifi,
} from 'lucide-react';
import {
  bankBridgeService,
  BankBridgeConfig,
  BankIncomingLogItem,
  UnpaidCompanyOrder,
} from '@/services/bankBridgeService';
import { handleApiError } from '@/lib/error-utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const STATUS_FILTERS = [
  'ALL',
  'UNMATCHED',
  'LATE_PAYMENT',
  'DOUBLE_PAYMENT',
  'MATCHED',
  'MATCHED_EASYSLIP_SYNC',
  'IGNORED',
  'DUPLICATE',
] as const;

function formatHour(h: number) {
  return `${String(h).padStart(2, '0')}:00`;
}

function statusBadgeVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'MATCHED':
    case 'MATCHED_EASYSLIP_SYNC':
      return 'default';
    case 'UNMATCHED':
    case 'LATE_PAYMENT':
    case 'DOUBLE_PAYMENT':
      return 'destructive';
    case 'IGNORED':
    case 'DUPLICATE':
      return 'secondary';
    default:
      return 'outline';
  }
}

function getTodayYmd() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? '01';
  return `${g('year')}-${g('month')}-${g('day')}`;
}

export default function BankBridgeMonitorPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [unresolvedOnly, setUnresolvedOnly] = useState(false);

  // Date-range Finance Reconciliation
  const todayYmd = getTodayYmd();
  const [reconFrom, setReconFrom] = useState(todayYmd);
  const [reconTo, setReconTo] = useState(todayYmd);

  // Editable form state for schedule & Tier-3 Gemini fallback
  const [activeStartHour, setActiveStartHour] = useState(7);
  const [activeEndHour, setActiveEndHour] = useState(23);
  const [geminiFallbackEnabled, setGeminiFallbackEnabled] = useState(true);
  const [geminiCap, setGeminiCap] = useState('0');

  // Inline row action states (Match to Order / Mark Refund Resolved)
  const [matchOrderInputs, setMatchOrderInputs] = useState<Record<number, string>>({});
  const [resolveNoteInputs, setResolveNoteInputs] = useState<Record<number, string>>({});

  const statusQuery = useQuery({
    queryKey: ['admin-bank-bridge-status'],
    queryFn: () => bankBridgeService.getStatus(),
    refetchInterval: 10_000,
  });

  const logsQuery = useQuery({
    queryKey: ['admin-bank-bridge-logs', statusFilter, unresolvedOnly],
    queryFn: () =>
      bankBridgeService.getLogs({
        status: statusFilter,
        unresolvedOnly,
        limit: 60,
      }),
    refetchInterval: 10_000,
  });

  const unpaidOrdersQuery = useQuery({
    queryKey: ['admin-bank-bridge-unpaid-orders'],
    queryFn: () => bankBridgeService.getUnpaidOrders(),
    refetchInterval: 15_000,
  });

  const reconQuery = useQuery({
    queryKey: ['admin-bank-bridge-recon', reconFrom, reconTo],
    queryFn: () => bankBridgeService.getReconciliation(reconFrom, reconTo),
  });

  const sendClosingMutation = useMutation({
    mutationFn: () => bankBridgeService.sendClosingReport(reconTo),
    onSuccess: (res) => {
      if (res.ok) toast.success(`Daily closing report (${res.date}) sent to Admin Telegram!`);
      else toast.error('Telegram closing report could not be sent — check bot config.');
    },
    onError: (err) => handleApiError(err, 'Failed sending closing report'),
  });

  useEffect(() => {
    const cfg = statusQuery.data?.config;
    if (!cfg) return;
    setActiveStartHour(cfg.activeStartHour);
    setActiveEndHour(cfg.activeEndHour);
    setGeminiFallbackEnabled(cfg.geminiFallbackEnabled);
    setGeminiCap(String(cfg.geminiAutoApproveMaxAmount ?? 0));
  }, [statusQuery.data?.config]);

  const updateConfigMutation = useMutation({
    mutationFn: (patch: Partial<BankBridgeConfig>) => bankBridgeService.updateConfig(patch),
    onSuccess: (next) => {
      toast.success(
        next.autoVerifyEnabled
          ? 'Bank Bridge settings saved (Auto-Verify ON)'
          : 'Bank Bridge manually PAUSED (EasySlip Backup Mode active)',
      );
      void queryClient.invalidateQueries({ queryKey: ['admin-bank-bridge-status'] });
    },
    onError: (err) => handleApiError(err, 'Failed to update Bank Bridge configuration'),
  });

  const testTelegramMutation = useMutation({
    mutationFn: () => bankBridgeService.testTelegram(),
    onSuccess: (res) => {
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    },
    onError: (err) => handleApiError(err, 'Failed to send Telegram test alert'),
  });

  const matchLogMutation = useMutation({
    mutationFn: ({ logId, orderId, note }: { logId: number; orderId: number; note?: string }) =>
      bankBridgeService.matchLogToOrder(logId, orderId, note),
    onSuccess: (res, vars) => {
      toast.success(`Deposit log #${vars.logId} linked to Order #${res.orderId} (${res.orderStatus})`);
      setMatchOrderInputs((prev) => ({ ...prev, [vars.logId]: '' }));
      void queryClient.invalidateQueries({ queryKey: ['admin-bank-bridge-logs'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-bank-bridge-status'] });
    },
    onError: (err) => handleApiError(err, 'Failed matching deposit to order'),
  });

  const resolveLogMutation = useMutation({
    mutationFn: ({ logId, note }: { logId: number; note: string }) =>
      bankBridgeService.resolveLog(logId, note),
    onSuccess: (_res, vars) => {
      toast.success(`Bank log #${vars.logId} marked resolved`);
      setResolveNoteInputs((prev) => ({ ...prev, [vars.logId]: '' }));
      void queryClient.invalidateQueries({ queryKey: ['admin-bank-bridge-logs'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-bank-bridge-status'] });
    },
    onError: (err) => handleApiError(err, 'Failed marking log resolved'),
  });

  const data = statusQuery.data;
  const cfg = data?.config;
  const health = data?.health;
  const summary = data?.todaySummary;
  const logs: BankIncomingLogItem[] = logsQuery.data?.items ?? [];
  const unpaidOrders: UnpaidCompanyOrder[] = unpaidOrdersQuery.data ?? [];
  const recon = reconQuery.data;

  const handleExportCsv = () => {
    const rows = recon?.rows ?? [];
    if (rows.length === 0) {
      toast.error('No verified payments found in this date range to export.');
      return;
    }
    const headers = [
      'Paid At',
      'Order ID',
      'Order Ref',
      'Shop',
      'Customer',
      'Order Status',
      'Order Total (THB)',
      'Bank Paid (THB)',
      'Satang Discount (THB)',
      'Verified By',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      headers.map(esc).join(','),
      ...rows.map((r) =>
        [
          new Date(r.paidAt).toLocaleString(),
          r.orderId,
          r.orderRef,
          r.shopName,
          r.customerName,
          r.orderStatus,
          r.orderTotal.toFixed(2),
          r.paidAmount.toFixed(2),
          r.satangDiscount.toFixed(2),
          r.verifiedBy,
        ]
          .map(esc)
          .join(','),
      ),
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mytogether-payment-reconciliation-${reconFrom}_to_${reconTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} payment rows to CSV.`);
  };

  const handleSaveSettings = () => {
    const capNum = Number(geminiCap);
    updateConfigMutation.mutate({
      activeStartHour,
      activeEndHour,
      geminiFallbackEnabled,
      geminiAutoApproveMaxAmount: Number.isFinite(capNum) && capNum >= 0 ? capNum : 0,
    });
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary" />
            Bank Payment Bridge &amp; Deposits
          </h1>
          <p className="text-sm text-muted-foreground">
            Tier-1 K SHOP / K BIZ Auto-Verify • Tier-2 EasySlip Backup • Tier-3 Gemini AI Slip Pre-Screen
            {data?.bangkokTime ? ` • Bangkok Time: ${data.bangkokTime}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => testTelegramMutation.mutate()}
            disabled={testTelegramMutation.isPending}
          >
            <Send className="mr-1.5 h-4 w-4" />
            {testTelegramMutation.isPending ? 'Sending...' : 'Test Telegram Alert'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void statusQuery.refetch();
              void logsQuery.refetch();
            }}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Live Status Banner */}
      {data && (
        <div
          className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            health?.bridgeOnline
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : health?.manualOverrideOff || health?.manualPausedOnDevice
                ? 'border-amber-500/40 bg-amber-500/10'
                : !data.withinOperatingHours
                  ? 'border-blue-500/40 bg-blue-500/10'
                  : 'border-destructive/40 bg-destructive/10'
          }`}
        >
          <div className="flex items-start gap-3">
            {health?.bridgeOnline ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 text-emerald-600 shrink-0" />
            ) : health?.manualOverrideOff || health?.manualPausedOnDevice ? (
              <PauseCircle className="mt-0.5 h-6 w-6 text-amber-600 shrink-0" />
            ) : !data.withinOperatingHours ? (
              <Moon className="mt-0.5 h-6 w-6 text-blue-600 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-6 w-6 text-destructive shrink-0" />
            )}
            <div>
              <p className="font-semibold text-sm">
                {health?.bridgeOnline
                  ? 'ACTIVE — Tier-1 K SHOP / K BIZ Zero-Screenshot Auto-Verify LIVE'
                  : health?.manualOverrideOff
                    ? 'MANUALLY PAUSED BY ADMIN — Running Tier-2 EasySlip Slip Upload Backup'
                    : health?.manualPausedOnDevice
                      ? 'MANUALLY PAUSED ON PHONE — Running Tier-2 EasySlip Slip Upload Backup'
                      : !data.withinOperatingHours
                        ? `NIGHT HOURS (${formatHour(cfg?.activeEndHour ?? 23)}–${formatHour(cfg?.activeStartHour ?? 7)}) — Phone Closed • EasySlip Backup Active`
                        : 'BRIDGE PHONE OFFLINE DURING OPERATING HOURS — Running Tier-2 EasySlip Backup'}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {data.telegramConfigured
                  ? 'Telegram Admin Ops Alerts: Connected ✅'
                  : 'Telegram Admin Ops Alerts: Not Configured ⚠️ (set ADMIN_TELEGRAM_CHAT_ID in server .env)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 rounded-lg bg-background/80 px-3 py-2 border">
            <Power className={`h-4 w-4 ${cfg?.autoVerifyEnabled ? 'text-emerald-600' : 'text-amber-600'}`} />
            <div className="text-xs">
              <div className="font-semibold">Master Auto-Verify</div>
              <div className="text-muted-foreground">
                {cfg?.autoVerifyEnabled ? 'ON (Automatic)' : 'OFF (Manual Slip Only)'}
              </div>
            </div>
            <Switch
              checked={Boolean(cfg?.autoVerifyEnabled)}
              disabled={updateConfigMutation.isPending}
              onCheckedChange={(checked) =>
                updateConfigMutation.mutate({ autoVerifyEnabled: checked })
              }
            />
          </div>
        </div>
      )}

      {/* Today's Reconciliation Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Bank Received Today ({summary?.date ?? '—'})</CardDescription>
            <CardTitle className="text-2xl text-emerald-600">
              ฿{(summary?.bankActualReceived ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Order Value: ฿{(summary?.orderTotalValue ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Satang Discount Absorbed</CardDescription>
            <CardTitle className="text-2xl">
              ฿{(summary?.totalSatangDiscount ?? 0).toFixed(2)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Shop payouts remain 100% full order value
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Verified Breakdown Today</CardDescription>
            <CardTitle className="text-lg">
              Noti: {summary?.bankNotiCount ?? 0} • EasySlip: {summary?.easySlipCount ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Gemini AI: {summary?.geminiCount ?? 0} • Admin Manual: {summary?.adminManualCount ?? 0}
          </CardContent>
        </Card>

        <Card
          className={
            (summary?.unmatchedPendingCount ?? 0) + (summary?.refundAlertPendingCount ?? 0) > 0
              ? 'border-destructive/50 bg-destructive/5'
              : ''
          }
        >
          <CardHeader className="pb-2">
            <CardDescription>Action Required (Unresolved)</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              {(summary?.unmatchedPendingCount ?? 0) + (summary?.refundAlertPendingCount ?? 0)}
              {(summary?.unmatchedPendingCount ?? 0) + (summary?.refundAlertPendingCount ?? 0) > 0 && (
                <ShieldAlert className="h-5 w-5 text-destructive" />
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Unmatched: {summary?.unmatchedPendingCount ?? 0} • Late/Double Refund: {summary?.refundAlertPendingCount ?? 0}
          </CardContent>
        </Card>
      </div>

      {/* Schedule / Tier-3 Gemini Settings + Connected Phones */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Operating Hours &amp; Tier-3 Gemini AI Settings
            </CardTitle>
            <CardDescription>
              Offline Telegram alerts are silenced outside operating hours (when the OPPO phone is closed at night).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Start Hour (Bangkok)</Label>
                <Select
                  value={String(activeStartHour)}
                  onValueChange={(v) => setActiveStartHour(Number(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOURS.map((h) => (
                      <SelectItem key={h} value={String(h)}>
                        {formatHour(h)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Close Hour (Bangkok)</Label>
                <Select
                  value={String(activeEndHour)}
                  onValueChange={(v) => setActiveEndHour(Number(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOURS.map((h) => (
                      <SelectItem key={h} value={String(h)}>
                        {formatHour(h)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5 pr-3">
                <div className="text-sm font-medium flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Tier-3 Gemini Vision AI Slip Pre-Screen
                </div>
                <p className="text-xs text-muted-foreground">
                  When EasySlip is down, Gemini rejects fake/wrong slips and summarizes valid slips on Telegram.
                </p>
              </div>
              <Switch
                checked={geminiFallbackEnabled}
                onCheckedChange={setGeminiFallbackEnabled}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                Emergency Gemini Auto-Approve Cap (THB) — 0 = Safe Pre-Screen Only (Recommended)
              </Label>
              <Input
                type="number"
                min={0}
                max={5000}
                value={geminiCap}
                onChange={(e) => setGeminiCap(e.target.value)}
                placeholder="0"
              />
              <p className="text-[11px] text-muted-foreground">
                Keep at <strong>0</strong> for 0% fake-slip fraud risk (Admin 1-click confirms). Raise temporarily (e.g. 300) only if EasySlip is down during peak rush.
              </p>
            </div>

            <Button
              onClick={handleSaveSettings}
              disabled={updateConfigMutation.isPending}
              className="w-full"
            >
              {updateConfigMutation.isPending ? 'Saving...' : 'Save Bridge Settings'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-primary" />
              Registered Bridge Phones ({data?.devices?.length ?? 0})
            </CardTitle>
            <CardDescription>
              Supports 1 or 2+ Active-Active Android phones running MyTogether NotiTracker.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(!data?.devices || data.devices.length === 0) && (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No bridge device heartbeats received yet. Open MyTogether NotiTracker on the OPPO phone and tap Test Connection.
              </p>
            )}
            {data?.devices?.map((dev) => (
              <div key={dev.deviceId} className="rounded-lg border p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm flex items-center gap-2">
                      {dev.deviceId}
                      <Badge
                        variant={
                          dev.online
                            ? 'default'
                            : dev.manualPaused
                              ? 'secondary'
                              : 'destructive'
                        }
                      >
                        {dev.online
                          ? 'ONLINE'
                          : dev.manualPaused
                            ? 'PAUSED'
                            : 'OFFLINE'}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {dev.deviceModel || 'Android'} • App v{dev.appVersion || '?'}
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    Last seen {dev.ageSeconds < 60 ? `${dev.ageSeconds}s ago` : `${Math.round(dev.ageSeconds / 60)}m ago`}
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    {dev.isCharging ? (
                      <BatteryCharging className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <BatteryMedium className="h-3.5 w-3.5" />
                    )}
                    {dev.batteryLevel >= 0 ? `${dev.batteryLevel}%` : '—'}
                    {dev.isCharging ? ' (Charging)' : ''}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Wifi className="h-3.5 w-3.5" />
                    {dev.networkType}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Bell className="h-3.5 w-3.5" />
                    Listener: {dev.listenerConnected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                {dev.allowedPackages && (
                  <div className="text-[11px] text-muted-foreground truncate">
                    Channels: {dev.allowedPackages}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Finance Date-Range Reconciliation & CSV Export */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              Finance Reconciliation &amp; CSV Export (KBank Statement Check)
            </CardTitle>
            <CardDescription>
              Compare bank deposits vs order totals &amp; satang discounts across any date range (Asia/Bangkok). Auto-sends daily closing report to Telegram 5 min after Close Hour.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              value={reconFrom}
              onChange={(e) => setReconFrom(e.target.value)}
              className="h-8 w-[145px] text-xs"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              value={reconTo}
              onChange={(e) => setReconTo(e.target.value)}
              className="h-8 w-[145px] text-xs"
            />
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={handleExportCsv}
              disabled={reconQuery.isLoading}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export CSV ({recon?.totals.totalOrders ?? 0})
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-8 text-xs"
              onClick={() => sendClosingMutation.mutate()}
              disabled={sendClosingMutation.isPending}
            >
              <Send className="mr-1.5 h-3.5 w-3.5" />
              Send Closing Telegram
            </Button>
          </div>
        </CardHeader>
        {recon && (
          <CardContent className="pt-0">
            <div className="grid gap-2 sm:grid-cols-4 rounded-lg border bg-muted/30 p-3 text-xs">
              <div>
                <div className="text-muted-foreground">Verified Orders</div>
                <div className="font-bold text-sm">
                  {recon.totals.totalOrders} (Noti {recon.totals.bankNotiCount} / EasySlip {recon.totals.easySlipCount} / Admin {recon.totals.adminManualCount})
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">Bank Actual Received</div>
                <div className="font-bold text-sm text-emerald-600">
                  ฿{recon.totals.bankActualReceived.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">Order Total (Shop Payout Base)</div>
                <div className="font-bold text-sm">
                  ฿{recon.totals.orderTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">Satang Discount Absorbed</div>
                <div className="font-bold text-sm">
                  ฿{recon.totals.totalSatangDiscount.toFixed(2)}
                </div>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Incoming Bank Notification Logs */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Incoming Bank Notifications (K SHOP / K BIZ / SMS)</CardTitle>
            <CardDescription>
              Real-time log of captured notifications. Link UNMATCHED deposits to orders or mark Late/Double refunds resolved.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs cursor-pointer rounded-md border px-2.5 py-1.5">
              <Switch
                checked={unresolvedOnly}
                onCheckedChange={setUnresolvedOnly}
              />
              <span>Unresolved Only</span>
            </label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTERS.map((s) => (
                  <SelectItem key={s} value={s} className="text-xs">
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[140px]">Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Source / Message</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead className="min-w-[260px]">Admin Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                      No bank notification logs match the current filter.
                    </TableCell>
                  </TableRow>
                )}
                {logs.map((log) => {
                  const needsAction =
                    ['UNMATCHED', 'LATE_PAYMENT', 'DOUBLE_PAYMENT'].includes(log.status) &&
                    !log.resolvedAt;
                  return (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        <div>{new Date(log.receivedAt).toLocaleString()}</div>
                        <div className="text-[11px] text-muted-foreground">{log.deviceId}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusBadgeVariant(log.status)} className="text-[10px]">
                          {log.status}
                        </Badge>
                        {log.parserUsed && (
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            {log.parserUsed}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold whitespace-nowrap">
                        {log.parsedAmount != null ? `฿${log.parsedAmount.toFixed(2)}` : '—'}
                      </TableCell>
                      <TableCell className="max-w-[340px]">
                        <div className="text-xs font-medium">{log.title || log.packageName}</div>
                        <div className="text-xs text-muted-foreground break-words">
                          {log.rawText}
                        </div>
                        {log.errorMessage && (
                          <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
                            {log.errorMessage}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {log.matchedOrderId ? (
                          <Link
                            to={`/orders/${log.matchedOrderId}`}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            Order #{log.matchedOrderId}
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {log.resolvedAt ? (
                          <div className="text-xs text-emerald-700 dark:text-emerald-400">
                            <div className="font-medium">Resolved ✓</div>
                            <div className="text-[11px] text-muted-foreground">
                              {log.resolvedNote || new Date(log.resolvedAt).toLocaleString()}
                            </div>
                          </div>
                        ) : needsAction ? (
                          <div className="space-y-1.5">
                            {log.status === 'UNMATCHED' && (
                              <div className="space-y-1.5">
                                {unpaidOrders.length > 0 && (
                                  <Select
                                    value={matchOrderInputs[log.id] ?? ''}
                                    onValueChange={(val) =>
                                      setMatchOrderInputs((prev) => ({
                                        ...prev,
                                        [log.id]: val,
                                      }))
                                    }
                                  >
                                    <SelectTrigger className="h-7 text-xs">
                                      <SelectValue placeholder="Quick-pick unpaid order..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {[...unpaidOrders]
                                        .sort((a, b) => {
                                          const amt = log.parsedAmount ?? 0;
                                          const diffA = Math.min(
                                            Math.abs(a.expectedAmount - amt),
                                            Math.abs(a.baseAmount - amt),
                                          );
                                          const diffB = Math.min(
                                            Math.abs(b.expectedAmount - amt),
                                            Math.abs(b.baseAmount - amt),
                                          );
                                          return diffA - diffB;
                                        })
                                        .map((ord) => {
                                          const amt = log.parsedAmount ?? 0;
                                          const closeMatch =
                                            amt > 0 &&
                                            (Math.abs(ord.expectedAmount - amt) < 1 ||
                                              Math.abs(ord.baseAmount - amt) < 1);
                                          return (
                                            <SelectItem
                                              key={ord.id}
                                              value={String(ord.id)}
                                              className="text-xs"
                                            >
                                              {closeMatch ? '⭐ ' : ''}
                                              {ord.orderRef} • {ord.shopName} • ฿{ord.expectedAmount.toFixed(2)}
                                            </SelectItem>
                                          );
                                        })}
                                    </SelectContent>
                                  </Select>
                                )}
                                <div className="flex items-center gap-1.5">
                                  <Input
                                    type="number"
                                    placeholder="Order ID"
                                    className="h-7 w-24 text-xs"
                                    value={matchOrderInputs[log.id] ?? ''}
                                    onChange={(e) =>
                                      setMatchOrderInputs((prev) => ({
                                        ...prev,
                                        [log.id]: e.target.value,
                                      }))
                                    }
                                  />
                                  <Button
                                    size="sm"
                                    className="h-7 text-xs px-2.5"
                                    disabled={
                                      matchLogMutation.isPending ||
                                      !Number(matchOrderInputs[log.id])
                                    }
                                    onClick={() =>
                                      matchLogMutation.mutate({
                                        logId: log.id,
                                        orderId: Number(matchOrderInputs[log.id]),
                                      })
                                    }
                                  >
                                    <Link2 className="mr-1 h-3 w-3" />
                                    Match
                                  </Button>
                                </div>
                              </div>
                            )}
                            <div className="flex items-center gap-1.5">
                              <Input
                                placeholder="Refund / resolve note..."
                                className="h-7 text-xs"
                                value={resolveNoteInputs[log.id] ?? ''}
                                onChange={(e) =>
                                  setResolveNoteInputs((prev) => ({
                                    ...prev,
                                    [log.id]: e.target.value,
                                  }))
                                }
                              />
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs px-2.5 shrink-0"
                                disabled={resolveLogMutation.isPending}
                                onClick={() =>
                                  resolveLogMutation.mutate({
                                    logId: log.id,
                                    note:
                                      resolveNoteInputs[log.id]?.trim() ||
                                      'Refunded / resolved by Admin',
                                  })
                                }
                              >
                                Resolve
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
