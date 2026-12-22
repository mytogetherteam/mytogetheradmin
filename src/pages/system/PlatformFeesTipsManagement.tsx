import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Gift,
  Heart,
  Loader2,
  Receipt,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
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
  platformFeeTipService,
  PlatformFeeTipConfigDTO,
  PlatformFeeTipStatsDTO,
} from "@/services/platformFeeTipService";

export default function PlatformFeesTipsManagement() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<PlatformFeeTipStatsDTO | null>(null);

  // Service Fee state
  const [serviceFeeEnabled, setServiceFeeEnabled] = useState(true);
  const [serviceFeePromoFree, setServiceFeePromoFree] = useState(false);
  const [tier1Max, setTier1Max] = useState("300");
  const [tier1Fee, setTier1Fee] = useState("5");
  const [tier2Max, setTier2Max] = useState("800");
  const [tier2Fee, setTier2Fee] = useState("9");
  const [tier3Fee, setTier3Fee] = useState("15");

  // MyTogether Tips state
  const [tipsEnabled, setTipsEnabled] = useState(true);
  const [tipsPresetsText, setTipsPresetsText] = useState("10, 20, 30");
  const [tipsPopularAmount, setTipsPopularAmount] = useState("20");
  const [tipsAllowCustom, setTipsAllowCustom] = useState(true);
  const [tipsMaxAmount, setTipsMaxAmount] = useState("500");

  const [tipsTitleEn, setTipsTitleEn] = useState("");
  const [tipsTitleMm, setTipsTitleMm] = useState("");
  const [tipsTitleTh, setTipsTitleTh] = useState("");
  const [tipsSubtitleEn, setTipsSubtitleEn] = useState("");
  const [tipsSubtitleMm, setTipsSubtitleMm] = useState("");
  const [tipsSubtitleTh, setTipsSubtitleTh] = useState("");
  const [tipsThankYouEn, setTipsThankYouEn] = useState("");
  const [tipsThankYouMm, setTipsThankYouMm] = useState("");
  const [tipsThankYouTh, setTipsThankYouTh] = useState("");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const applyConfig = (c: PlatformFeeTipConfigDTO) => {
    setServiceFeeEnabled(c.serviceFeeEnabled !== false);
    setServiceFeePromoFree(c.serviceFeePromoFree === true);
    setTier1Max(String(c.serviceFeeTier1Max ?? 300));
    setTier1Fee(String(c.serviceFeeTier1Fee ?? 5));
    setTier2Max(String(c.serviceFeeTier2Max ?? 800));
    setTier2Fee(String(c.serviceFeeTier2Fee ?? 9));
    setTier3Fee(String(c.serviceFeeTier3Fee ?? 15));

    setTipsEnabled(c.tipsEnabled !== false);
    setTipsPresetsText((c.tipsPresets ?? [10, 20, 30]).join(", "));
    setTipsPopularAmount(String(c.tipsPopularAmount ?? 20));
    setTipsAllowCustom(c.tipsAllowCustom !== false);
    setTipsMaxAmount(String(c.tipsMaxAmount ?? 500));

    setTipsTitleEn(c.tipsTitleEn ?? "");
    setTipsTitleMm(c.tipsTitleMm ?? "");
    setTipsTitleTh(c.tipsTitleTh ?? "");
    setTipsSubtitleEn(c.tipsSubtitleEn ?? "");
    setTipsSubtitleMm(c.tipsSubtitleMm ?? "");
    setTipsSubtitleTh(c.tipsSubtitleTh ?? "");
    setTipsThankYouEn(c.tipsThankYouEn ?? "");
    setTipsThankYouMm(c.tipsThankYouMm ?? "");
    setTipsThankYouTh(c.tipsThankYouTh ?? "");
    setUpdatedAt(c.updatedAt ?? null);
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, st] = await Promise.all([
        platformFeeTipService.get(),
        platformFeeTipService.getStats().catch(() => null),
      ]);
      applyConfig(cfg);
      if (st) setStats(st);
    } catch (err) {
      handleApiError(err, "Failed to load platform fee & tip configuration");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const parsedPresets = tipsPresetsText
    .split(",")
    .map((s) => Math.round(Number(s.trim())))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 1000);

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await platformFeeTipService.update({
        serviceFeeEnabled,
        serviceFeePromoFree,
        serviceFeeTier1Max: Number(tier1Max) || 300,
        serviceFeeTier1Fee: Number(tier1Fee) || 0,
        serviceFeeTier2Max: Number(tier2Max) || 800,
        serviceFeeTier2Fee: Number(tier2Fee) || 0,
        serviceFeeTier3Fee: Number(tier3Fee) || 0,
        tipsEnabled,
        tipsPresets: parsedPresets.length > 0 ? parsedPresets : [10, 20, 30],
        tipsPopularAmount: Number(tipsPopularAmount) || 20,
        tipsAllowCustom,
        tipsMaxAmount: Number(tipsMaxAmount) || 500,
        tipsTitleEn,
        tipsTitleMm,
        tipsTitleTh,
        tipsSubtitleEn,
        tipsSubtitleMm,
        tipsSubtitleTh,
        tipsThankYouEn,
        tipsThankYouMm,
        tipsThankYouTh,
      });
      applyConfig(saved);
      toast.success("Platform Service Fee & MyTogether Tips settings saved!");
    } catch (err) {
      handleApiError(err, "Failed to save platform fee & tip settings");
    } finally {
      setSaving(false);
    }
  };

  const fmtBaht = (n: number) =>
    `฿${Number(n || 0).toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;

  const tipRate = (bucket?: { tippedOrders: number; verifiedOrders: number }) => {
    if (!bucket || bucket.verifiedOrders <= 0) return "0%";
    return `${((bucket.tippedOrders / bucket.verifiedOrders) * 100).toFixed(1)}%`;
  };

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Service Fees & MyTogether Tips
            </h1>
            <Badge variant="secondary" className="gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Verified Shops Only
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Control Verified Shop tiered Service Fees and optional Customer App Tips
            for the MyTogether team (completely hidden from Shop App).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAll}
            disabled={loading || saving}
          >
            <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={handleSave} disabled={loading || saving}>
            {saving ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            Save Settings
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Today (Bangkok Time)</span>
              <Badge variant="outline">{tipRate(stats?.today)} tipped</Badge>
            </CardDescription>
            <CardTitle className="text-2xl">
              {fmtBaht(
                (stats?.today.serviceFeeTotal ?? 0) +
                  (stats?.today.platformTipTotal ?? 0),
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1">
            <div className="flex justify-between">
              <span>Service Fees</span>
              <span className="font-semibold text-foreground">
                {fmtBaht(stats?.today.serviceFeeTotal ?? 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>MyTogether Tips ({stats?.today.tippedOrders ?? 0} orders)</span>
              <span className="font-semibold text-amber-600">
                {fmtBaht(stats?.today.platformTipTotal ?? 0)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Last 30 Days</span>
              <Badge variant="outline">{tipRate(stats?.last30Days)} tipped</Badge>
            </CardDescription>
            <CardTitle className="text-2xl">
              {fmtBaht(
                (stats?.last30Days.serviceFeeTotal ?? 0) +
                  (stats?.last30Days.platformTipTotal ?? 0),
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1">
            <div className="flex justify-between">
              <span>Service Fees</span>
              <span className="font-semibold text-foreground">
                {fmtBaht(stats?.last30Days.serviceFeeTotal ?? 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>
                MyTogether Tips ({stats?.last30Days.tippedOrders ?? 0} orders)
              </span>
              <span className="font-semibold text-amber-600">
                {fmtBaht(stats?.last30Days.platformTipTotal ?? 0)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>All Time</span>
              <Badge variant="outline">{tipRate(stats?.allTime)} tipped</Badge>
            </CardDescription>
            <CardTitle className="text-2xl">
              {fmtBaht(
                (stats?.allTime.serviceFeeTotal ?? 0) +
                  (stats?.allTime.platformTipTotal ?? 0),
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1">
            <div className="flex justify-between">
              <span>Service Fees</span>
              <span className="font-semibold text-foreground">
                {fmtBaht(stats?.allTime.serviceFeeTotal ?? 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>
                MyTogether Tips ({stats?.allTime.tippedOrders ?? 0} orders)
              </span>
              <span className="font-semibold text-amber-600">
                {fmtBaht(stats?.allTime.platformTipTotal ?? 0)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: MyTogether Tips Settings */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-pink-500" />
                    MyTogether Team Tips (Customer App Only)
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Shown ONLY on Verified Shop online-payment checkouts in Customer
                    App. Hidden completely from Shop App & kitchen slips.
                  </CardDescription>
                </div>
                <Switch
                  checked={tipsEnabled}
                  onCheckedChange={setTipsEnabled}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tipsPresets">Preset Buttons (THB)</Label>
                  <Input
                    id="tipsPresets"
                    value={tipsPresetsText}
                    onChange={(e) => setTipsPresetsText(e.target.value)}
                    placeholder="10, 20, 30"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Comma-separated amounts
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tipsPopular">Popular Highlight (THB)</Label>
                  <Input
                    id="tipsPopular"
                    type="number"
                    value={tipsPopularAmount}
                    onChange={(e) => setTipsPopularAmount(e.target.value)}
                    placeholder="20"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Shows “Most chosen” badge
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tipsMax">Max Custom Tip (THB)</Label>
                  <Input
                    id="tipsMax"
                    type="number"
                    value={tipsMaxAmount}
                    onChange={(e) => setTipsMaxAmount(e.target.value)}
                    placeholder="500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">Allow Custom Tip Input</p>
                  <p className="text-xs text-muted-foreground">
                    Lets generous customers enter their own amount up to the max cap.
                  </p>
                </div>
                <Switch
                  checked={tipsAllowCustom}
                  onCheckedChange={setTipsAllowCustom}
                />
              </div>

              {/* Live 3-Language Copy Editor */}
              <div className="space-y-4 pt-2 border-t">
                <p className="text-sm font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Customer App Prompt Texts (Live — No App Update Needed)
                </p>

                {/* Myanmar */}
                <div className="rounded-lg bg-muted/40 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Myanmar (မြန်မာ)
                  </p>
                  <div className="space-y-1">
                    <Label className="text-xs">Title</Label>
                    <Input
                      value={tipsTitleMm}
                      onChange={(e) => setTipsTitleMm(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Subtitle</Label>
                    <Textarea
                      rows={2}
                      value={tipsSubtitleMm}
                      onChange={(e) => setTipsSubtitleMm(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Thank-you message (when selected)</Label>
                    <Input
                      value={tipsThankYouMm}
                      onChange={(e) => setTipsThankYouMm(e.target.value)}
                    />
                  </div>
                </div>

                {/* English */}
                <div className="rounded-lg bg-muted/40 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    English
                  </p>
                  <div className="space-y-1">
                    <Label className="text-xs">Title</Label>
                    <Input
                      value={tipsTitleEn}
                      onChange={(e) => setTipsTitleEn(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Subtitle</Label>
                    <Textarea
                      rows={2}
                      value={tipsSubtitleEn}
                      onChange={(e) => setTipsSubtitleEn(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Thank-you message (when selected)</Label>
                    <Input
                      value={tipsThankYouEn}
                      onChange={(e) => setTipsThankYouEn(e.target.value)}
                    />
                  </div>
                </div>

                {/* Thai */}
                <div className="rounded-lg bg-muted/40 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Thai (ไทย)
                  </p>
                  <div className="space-y-1">
                    <Label className="text-xs">Title</Label>
                    <Input
                      value={tipsTitleTh}
                      onChange={(e) => setTipsTitleTh(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Subtitle</Label>
                    <Textarea
                      rows={2}
                      value={tipsSubtitleTh}
                      onChange={(e) => setTipsSubtitleTh(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Thank-you message (when selected)</Label>
                    <Input
                      value={tipsThankYouTh}
                      onChange={(e) => setTipsThankYouTh(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* RIGHT: Service Fee Settings + Live Preview */}
          <div className="lg:col-span-5 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Receipt className="w-5 h-5 text-rose-500" />
                      Verified Shop Service Fee
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Tiered fee on Verified Shop orders (Delivery & Pick-Up). Always
                      ฿0 for Unverified Shops.
                    </CardDescription>
                  </div>
                  <Switch
                    checked={serviceFeeEnabled}
                    onCheckedChange={setServiceFeeEnabled}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">
                      Promo Mode (Waive to ฿0)
                    </p>
                    <p className="text-xs text-emerald-700">
                      Shows strikethrough fee + “฿0 Promo” badge at checkout.
                    </p>
                  </div>
                  <Switch
                    checked={serviceFeePromoFree}
                    onCheckedChange={setServiceFeePromoFree}
                  />
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Tier 1: Food under (THB)</Label>
                      <Input
                        type="number"
                        value={tier1Max}
                        onChange={(e) => setTier1Max(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Tier 1 Fee (THB)</Label>
                      <Input
                        type="number"
                        value={tier1Fee}
                        onChange={(e) => setTier1Fee(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Tier 2: Food under (THB)</Label>
                      <Input
                        type="number"
                        value={tier2Max}
                        onChange={(e) => setTier2Max(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Tier 2 Fee (THB)</Label>
                      <Input
                        type="number"
                        value={tier2Fee}
                        onChange={(e) => setTier2Fee(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Tier 3: Food ≥ {tier2Max} THB</Label>
                      <Input disabled value={`≥ ฿${tier2Max}`} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Tier 3 Fee (THB)</Label>
                      <Input
                        type="number"
                        value={tier3Fee}
                        onChange={(e) => setTier3Fee(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Live Customer App Tip Card Preview */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Gift className="w-4 h-4 text-amber-500" />
                  Customer Checkout Tip Preview (MM)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/90 to-rose-50/70 p-4 space-y-3">
                  <p className="text-sm font-bold text-slate-900 leading-relaxed">
                    {tipsTitleMm || "—"}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {tipsSubtitleMm || "—"}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(parsedPresets.length > 0 ? parsedPresets : [10, 20, 30]).map(
                      (amt) => {
                        const isPop = amt === Number(tipsPopularAmount);
                        return (
                          <span
                            key={amt}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                              isPop
                                ? "bg-rose-500 text-white border-rose-500 shadow-sm"
                                : "bg-white text-slate-800 border-slate-200"
                            }`}
                          >
                            ฿{amt}
                            {isPop && (
                              <span className="text-[10px] opacity-95">
                                · အများဆုံး 💛
                              </span>
                            )}
                          </span>
                        );
                      },
                    )}
                    {tipsAllowCustom && (
                      <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-dashed border-slate-300">
                        စိတ်ကြိုက်
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-emerald-700 pt-1">
                    {tipsThankYouMm}
                  </p>
                </div>

                {updatedAt && (
                  <p className="text-[11px] text-muted-foreground mt-3 text-right">
                    Last updated: {new Date(updatedAt).toLocaleString()}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
