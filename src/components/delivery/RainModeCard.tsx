import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  CloudRain,
  Loader2,
  RefreshCw,
  Save,
  Sun,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { handleApiError } from "@/lib/error-utils";
import {
  deliveryRangeService,
  LiveWeatherSnapshotDTO,
  RainModeConfigDTO,
  StuckOrderSnapshotDTO,
} from "@/services/deliveryRangeService";

export function RainModeCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [rainSurgeThb, setRainSurgeThb] = useState("20");
  const [rainMaxDeliveryKm, setRainMaxDeliveryKm] = useState("6");
  const [extraEtaMinutes, setExtraEtaMinutes] = useState("15");
  const [autoWeatherCheckEnabled, setAutoWeatherCheckEnabled] = useState(true);
  const [rainAlertThresholdMm, setRainAlertThresholdMm] = useState("2");
  const [stuckOrderAlertCount, setStuckOrderAlertCount] = useState("2");
  const [noticeMm, setNoticeMm] = useState("");
  const [noticeEn, setNoticeEn] = useState("");
  const [noticeTh, setNoticeTh] = useState("");

  const [weather, setWeather] = useState<LiveWeatherSnapshotDTO | null>(null);
  const [stuckOrders, setStuckOrders] = useState<StuckOrderSnapshotDTO[]>([]);
  const [stuckOver4mCount, setStuckOver4mCount] = useState(0);

  const applyConfig = (c: RainModeConfigDTO) => {
    setEnabled(c.enabled === true);
    setRainSurgeThb(String(c.rainSurgeThb ?? 20));
    setRainMaxDeliveryKm(String(c.rainMaxDeliveryKm ?? 6));
    setExtraEtaMinutes(String(c.extraEtaMinutes ?? 15));
    setAutoWeatherCheckEnabled(c.autoWeatherCheckEnabled !== false);
    setRainAlertThresholdMm(String(c.rainAlertThresholdMm ?? 2));
    setStuckOrderAlertCount(String(c.stuckOrderAlertCount ?? 2));
    setNoticeMm(c.noticeMm ?? "");
    setNoticeEn(c.noticeEn ?? "");
    setNoticeTh(c.noticeTh ?? "");
  };

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await deliveryRangeService.getRainMode();
      applyConfig(res.config);
      setWeather(res.weather);
      setStuckOrders(res.stuckOrders ?? []);
      setStuckOver4mCount(res.stuckOver4mCount ?? 0);
    } catch (err) {
      handleApiError(err, "Failed to load Rain Mode status");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const handleQuickToggle = async (next: boolean) => {
    setEnabled(next);
    setSaving(true);
    try {
      const updated = await deliveryRangeService.updateRainMode({ enabled: next });
      applyConfig(updated);
      toast.success(
        next
          ? `🌧️ Rain Mode ON (Surge +฿${updated.rainSurgeThb} · Max ${updated.rainMaxDeliveryKm} km · +${updated.extraEtaMinutes}m ETA)`
          : "☀️ Rain Mode OFF — Normal delivery range & pricing restored",
      );
    } catch (err) {
      setEnabled(!next);
      handleApiError(err, "Failed to toggle Rain Mode");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await deliveryRangeService.updateRainMode({
        enabled,
        rainSurgeThb: Number(rainSurgeThb) || 0,
        rainMaxDeliveryKm: Number(rainMaxDeliveryKm) || 6,
        extraEtaMinutes: Number(extraEtaMinutes) || 15,
        autoWeatherCheckEnabled,
        rainAlertThresholdMm: Number(rainAlertThresholdMm) || 2,
        stuckOrderAlertCount: Number(stuckOrderAlertCount) || 2,
        noticeMm,
        noticeEn,
        noticeTh,
      });
      applyConfig(updated);
      toast.success("Rain Mode & Watchdog settings saved!");
    } catch (err) {
      handleApiError(err, "Failed to save Rain Mode settings");
    } finally {
      setSaving(false);
    }
  };

  const handleCheckNow = async () => {
    setChecking(true);
    try {
      const res = await deliveryRangeService.checkRainNow();
      applyConfig(res.config);
      setWeather(res.weather);
      setStuckOrders(res.stuckOrders ?? []);
      setStuckOver4mCount(res.stuckOver4mCount ?? 0);
      toast.success("Live weather & Lalamove watchdog refreshed");
    } catch (err) {
      handleApiError(err, "Failed to refresh weather & watchdog");
    } finally {
      setChecking(false);
    }
  };

  return (
    <Card
      className={
        enabled
          ? "border-2 border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 shadow-md"
          : ""
      }
    >
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg">
              {enabled ? (
                <CloudRain className="h-5 w-5 text-blue-600" />
              ) : (
                <Sun className="h-5 w-5 text-amber-500" />
              )}
              <span>1-Click Rain Mode & Live Lalamove Watchdog</span>
              <Badge variant={enabled ? "default" : "secondary"}>
                {enabled ? "RAIN MODE ACTIVE" : "NORMAL MODE"}
              </Badge>
            </CardTitle>
            <CardDescription>
              Auto-monitors Bangkok weather (Open-Meteo) + Lalamove{" "}
              <code className="text-xs">ASSIGNING_DRIVER</code> delays (4m Shop Boost
              prompt → 7m Ops Telegram → 12m Urgent Rescue + Customer update).
            </CardDescription>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleCheckNow()}
              disabled={loading || checking}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 mr-1.5 ${checking ? "animate-spin" : ""}`}
              />
              Check Weather & Orders
            </Button>
            <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5">
              <span className="text-xs font-semibold">Rain Mode</span>
              <Switch
                checked={enabled}
                disabled={loading || saving}
                onCheckedChange={(v) => void handleQuickToggle(v)}
              />
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Live Telemetry Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border bg-background p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">
                Live Weather (Bangkok · Open-Meteo Free)
              </p>
              <p className="text-sm font-semibold mt-0.5">
                {weather
                  ? `${weather.label} · ${weather.rainMm} mm/h`
                  : "Loading..."}
              </p>
              {weather?.checkedAt && (
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Checked: {new Date(weather.checkedAt).toLocaleTimeString()}
                </p>
              )}
            </div>
            <Badge variant={weather?.isRaining ? "destructive" : "secondary"}>
              {weather?.isRaining ? "🌧️ Raining" : "☀️ Dry"}
            </Badge>
          </div>

          <div className="rounded-xl border bg-background p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">
                Lalamove Watchdog (Active ASSIGNING_DRIVER)
              </p>
              <p className="text-sm font-semibold mt-0.5">
                {stuckOrders.length} searching · {stuckOver4mCount} waiting ≥ 4 mins
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                4m Shop Boost · 7m Admin Telegram · 12m Rescue
              </p>
            </div>
            <Badge variant={stuckOver4mCount > 0 ? "destructive" : "secondary"}>
              {stuckOver4mCount > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {stuckOver4mCount} Slow
                </span>
              ) : (
                "Healthy"
              )}
            </Badge>
          </div>
        </div>

        {/* Stuck Orders Table (only when any are waiting) */}
        {stuckOrders.length > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-2">
            <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
              Currently Searching for Lalamove Rider ({stuckOrders.length})
            </p>
            <div className="space-y-1.5">
              {stuckOrders.map((o) => (
                <div
                  key={o.orderId}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs bg-background rounded-lg px-3 py-2 border"
                >
                  <span className="font-semibold">
                    {o.orderRef} · {o.shopName}
                    {o.shopPhone ? ` (${o.shopPhone})` : ""}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">
                      Food: ฿{o.itemPrice}
                    </span>
                    <Badge
                      variant={o.waitMinutes >= 7 ? "destructive" : "secondary"}
                    >
                      {o.waitMinutes} mins
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Rain Surge (THB, 0 = none)</Label>
            <Input
              type="number"
              value={rainSurgeThb}
              onChange={(e) => setRainSurgeThb(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Rain Max Radius (km)</Label>
            <Input
              type="number"
              value={rainMaxDeliveryKm}
              onChange={(e) => setRainMaxDeliveryKm(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Extra ETA (+mins)</Label>
            <Input
              type="number"
              value={extraEtaMinutes}
              onChange={(e) => setExtraEtaMinutes(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Rain Alert ≥ (mm/h)</Label>
            <Input
              type="number"
              step="0.5"
              value={rainAlertThresholdMm}
              onChange={(e) => setRainAlertThresholdMm(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Spike Alert (≥ orders)</Label>
            <Input
              type="number"
              value={stuckOrderAlertCount}
              onChange={(e) => setStuckOrderAlertCount(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border bg-background p-3">
          <div>
            <p className="text-xs font-semibold">
              Auto Weather Check (Open-Meteo every 15 mins)
            </p>
            <p className="text-[11px] text-muted-foreground">
              Sends Admin Telegram alert automatically when heavy rain starts in Bangkok.
            </p>
          </div>
          <Switch
            checked={autoWeatherCheckEnabled}
            onCheckedChange={setAutoWeatherCheckEnabled}
          />
        </div>

        {/* Customer Checkout Rain Notice */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Customer Rain Notice (MM)</Label>
            <Textarea
              rows={2}
              value={noticeMm}
              onChange={(e) => setNoticeMm(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Customer Rain Notice (EN)</Label>
            <Textarea
              rows={2}
              value={noticeEn}
              onChange={(e) => setNoticeEn(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Customer Rain Notice (TH)</Label>
            <Textarea
              rows={2}
              value={noticeTh}
              onChange={(e) => setNoticeTh(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button size="sm" onClick={() => void handleSave()} disabled={loading || saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-1.5" />
            )}
            Save Rain Mode Settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
