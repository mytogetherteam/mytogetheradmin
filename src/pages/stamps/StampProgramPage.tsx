import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { InfiniteSearchableSelect } from "@/components/ui/infinite-searchable-select";
import { ShopService } from "@/services/shopService";
import {
  stampService,
  StampProgram,
  StampRewardType,
  ShopStampProgram,
} from "@/services/stampService";
import { refreshCustomShopsOnly } from "./stampProgramRefresh";

const emptyProgram: StampProgram = {
  isActive: false,
  stampLimit: 6,
  rewardType: "PERCENTAGE",
  rewardValue: 0,
  customShops: [],
};

type ShopOption = { label: string; value: string };

function numberText(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return String(value);
}

function typedNumber(raw: string, allowDecimal: boolean): string {
  const cleaned = allowDecimal ? raw.replace(/[^\d.]/g, "") : raw.replace(/\D/g, "");
  if (cleaned === "") return "";
  if (!allowDecimal) return cleaned.replace(/^0+(?=\d)/, "");

  const [wholeRaw, ...fractionParts] = cleaned.split(".");
  const whole = (wholeRaw || "0").replace(/^0+(?=\d)/, "") || "0";
  if (fractionParts.length === 0) return wholeRaw === "" ? `0.` : whole;
  return `${whole}.${fractionParts.join("").slice(0, 2)}`;
}

function parsedNumber(raw: string, fallback: number): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function rewardLabel(type: StampRewardType, value: number): string {
  if (type === "FREE_DELIVERY") return "Free delivery";
  if (type === "PERCENTAGE") return `${value}% off food`;
  return `฿${value} off food`;
}

function shopLabel(shop: { nameEn?: string | null }, shopId: number): string {
  return shop.nameEn?.trim() || `Shop #${shopId}`;
}

function validateStampSettings(
  limitText: string,
  rewardType: StampRewardType,
  valueText: string,
): string | null {
  const limit = parsedNumber(limitText, Number.NaN);
  if (!Number.isInteger(limit) || limit < 1 || limit > 30) {
    return "Stamps to fill the card must be from 1 to 30";
  }
  if (rewardType === "FREE_DELIVERY") return null;
  const value = parsedNumber(valueText, Number.NaN);
  if (!Number.isFinite(value) || value < 0) {
    return rewardType === "PERCENTAGE" ? "Enter a percent" : "Enter a baht amount";
  }
  if (rewardType === "PERCENTAGE" && value > 100) {
    return "Percent cannot be more than 100";
  }
  return null;
}

export default function StampProgramPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [program, setProgram] = useState<StampProgram>(emptyProgram);
  const [stampLimitText, setStampLimitText] = useState("6");
  const [rewardValueText, setRewardValueText] = useState("0");

  const [selectedShop, setSelectedShop] = useState<ShopOption | null>(null);
  const [shopLoading, setShopLoading] = useState(false);
  const [shopReady, setShopReady] = useState(false);
  const [shopLoadError, setShopLoadError] = useState<string | null>(null);
  const [shopSaving, setShopSaving] = useState(false);
  const [shopExists, setShopExists] = useState(false);
  const [shopActive, setShopActive] = useState(true);
  const [shopRewardType, setShopRewardType] = useState<StampRewardType>("PERCENTAGE");
  const [shopLimitText, setShopLimitText] = useState("6");
  const [shopValueText, setShopValueText] = useState("0");
  const shopLoadId = useRef(0);

  const applyProgram = (next: StampProgram) => {
    setProgram(next);
    setStampLimitText(numberText(next.stampLimit));
    setRewardValueText(numberText(next.rewardValue));
  };

  const applyShopProgram = (next: ShopStampProgram) => {
    setShopExists(Boolean(next.exists));
    setShopActive(next.isActive);
    setShopRewardType(next.rewardType);
    setShopLimitText(numberText(next.stampLimit));
    setShopValueText(numberText(next.rewardValue));
  };

  const resetShopForm = () => {
    setShopReady(false);
    setShopExists(false);
    setShopActive(true);
    setShopRewardType("PERCENTAGE");
    setShopLimitText("6");
    setShopValueText("0");
  };

  const loadProgram = async () => {
    const next = await stampService.get();
    applyProgram({ ...emptyProgram, ...next });
  };

  useEffect(() => {
    loadProgram()
      .catch((error) => toast.error(error?.message || "Could not load stamp settings"))
      .finally(() => setLoading(false));
  }, []);

  const fetchShopData = useCallback(async (page: number, size: number, search: string) => {
    const res = await ShopService.getAllShops(page, size, search);
    return {
      content: res.content.map((shop) => ({
        label: shop.nameEn || shop.name,
        value: String(shop.id),
      })),
      last: res.last,
    };
  }, []);

  const loadShopProgram = async (shop: ShopOption) => {
    const loadId = ++shopLoadId.current;
    setSelectedShop(shop);
    setShopLoading(true);
    setShopLoadError(null);
    resetShopForm();
    try {
      const next = await stampService.getShop(Number(shop.value));
      if (loadId !== shopLoadId.current) return;
      applyShopProgram(next);
      setShopReady(true);
    } catch (error: any) {
      if (loadId !== shopLoadId.current) return;
      const message = error?.message || "Could not load this shop stamp";
      setShopLoadError(message);
      toast.error(message);
    } finally {
      if (loadId === shopLoadId.current) setShopLoading(false);
    }
  };

  const save = async () => {
    const error = validateStampSettings(stampLimitText, program.rewardType, rewardValueText);
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      const saved = await stampService.update({
        isActive: program.isActive,
        stampLimit: parsedNumber(stampLimitText, 6),
        rewardType: program.rewardType,
        rewardValue: program.rewardType === "FREE_DELIVERY" ? 0 : parsedNumber(rewardValueText, 0),
      });
      applyProgram({ ...program, ...saved, customShops: saved.customShops ?? program.customShops });
      toast.success("Global stamp settings saved");
      try {
        const next = await stampService.get();
        setProgram((current) => refreshCustomShopsOnly(current, next));
      } catch (refreshError: any) {
        toast.error(refreshError?.message || "Global stamp saved, but the custom shop list could not refresh");
      }
    } catch (error: any) {
      toast.error(error?.message || "Could not save stamp settings");
    } finally {
      setSaving(false);
    }
  };

  const saveShop = async () => {
    if (!selectedShop) {
      toast.error("Select a shop first");
      return;
    }
    if (!shopReady) {
      toast.error("Load this shop stamp before saving");
      return;
    }
    const error = validateStampSettings(shopLimitText, shopRewardType, shopValueText);
    if (error) {
      toast.error(error);
      return;
    }
    setShopSaving(true);
    try {
      const saved = await stampService.updateShop(Number(selectedShop.value), {
        isActive: shopActive,
        stampLimit: parsedNumber(shopLimitText, 6),
        rewardType: shopRewardType,
        rewardValue: shopRewardType === "FREE_DELIVERY" ? 0 : parsedNumber(shopValueText, 0),
      });
      applyShopProgram({ ...saved, exists: true });
      toast.success(shopExists ? "Shop stamp saved" : "Shop custom stamp created");
      try {
        const next = await stampService.get();
        setProgram((current) => refreshCustomShopsOnly(current, next));
      } catch (refreshError: any) {
        toast.error(refreshError?.message || "Shop stamp saved, but the shop list could not refresh");
      }
    } catch (error: any) {
      toast.error(error?.message || "Could not save this shop stamp");
    } finally {
      setShopSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-muted-foreground">Loading stamp settings...</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Global stamp</h1>
        <p className="text-sm text-muted-foreground">
          One customer card that works at every shop. Changing these settings does not change a shop&apos;s custom stamp.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Program</CardTitle>
          <CardDescription>Customers collect stamps until the card is full, then choose whether to use the reward.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="stamp-active">Global stamp is on</Label>
            <Switch
              id="stamp-active"
              checked={program.isActive}
              onCheckedChange={(isActive) => setProgram({ ...program, isActive })}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="stamp-limit">Stamps to fill the card</Label>
              <Input
                id="stamp-limit"
                type="text"
                inputMode="numeric"
                value={stampLimitText}
                onChange={(e) => setStampLimitText(typedNumber(e.target.value, false))}
                onBlur={() => {
                  if (stampLimitText === "") setStampLimitText("6");
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="stamp-reward">Reward</Label>
              <select
                id="stamp-reward"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={program.rewardType}
                onChange={(e) =>
                  setProgram({ ...program, rewardType: e.target.value as StampRewardType })
                }
              >
                <option value="PERCENTAGE">Percentage off food</option>
                <option value="FIXED_AMOUNT">Baht amount off food</option>
                <option value="FREE_DELIVERY">Free delivery</option>
              </select>
            </div>
            {program.rewardType !== "FREE_DELIVERY" && (
              <div className="space-y-2">
                <Label htmlFor="stamp-value">
                  {program.rewardType === "PERCENTAGE" ? "Percent" : "Baht amount"}
                </Label>
                <Input
                  id="stamp-value"
                  type="text"
                  inputMode="decimal"
                  value={rewardValueText}
                  onChange={(e) => setRewardValueText(typedNumber(e.target.value, true))}
                  onBlur={() => {
                    if (rewardValueText === "" || rewardValueText === ".") setRewardValueText("0");
                  }}
                />
              </div>
            )}
          </div>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save global stamp"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Shop custom stamp</CardTitle>
          <CardDescription>
            Create or edit one shop&apos;s own stamp. This stays the same when the global stamp changes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Select shop</Label>
            <InfiniteSearchableSelect
              placeholder="Search and select shop..."
              fetchData={fetchShopData}
              valueKey="value"
              labelKey="label"
              selectedValue={selectedShop}
              onChange={(data) => {
                if (!data) {
                  shopLoadId.current += 1;
                  setSelectedShop(null);
                  setShopLoading(false);
                  setShopLoadError(null);
                  resetShopForm();
                  return;
                }
                void loadShopProgram(data);
              }}
            />
          </div>

          {selectedShop && shopLoading && (
            <p className="text-sm text-muted-foreground">Loading shop stamp...</p>
          )}

          {selectedShop && !shopLoading && shopLoadError && (
            <div className="space-y-3">
              <p className="text-sm text-destructive">{shopLoadError}</p>
              <Button type="button" variant="outline" onClick={() => void loadShopProgram(selectedShop)}>
                Try again
              </Button>
            </div>
          )}

          {selectedShop && !shopLoading && shopReady && (
            <>
              <p className="text-sm text-muted-foreground">
                {shopExists
                  ? `${selectedShop.label} already has a custom stamp.`
                  : `${selectedShop.label} has no custom stamp yet. Saving creates one.`}
              </p>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="shop-stamp-active">Shop stamp is on</Label>
                <Switch
                  id="shop-stamp-active"
                  checked={shopActive}
                  onCheckedChange={setShopActive}
                />
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="shop-stamp-limit">Stamps to fill the card</Label>
                  <Input
                    id="shop-stamp-limit"
                    type="text"
                    inputMode="numeric"
                    value={shopLimitText}
                    onChange={(e) => setShopLimitText(typedNumber(e.target.value, false))}
                    onBlur={() => {
                      if (shopLimitText === "") setShopLimitText("6");
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shop-stamp-reward">Reward</Label>
                  <select
                    id="shop-stamp-reward"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={shopRewardType}
                    onChange={(e) => setShopRewardType(e.target.value as StampRewardType)}
                  >
                    <option value="PERCENTAGE">Percentage off food</option>
                    <option value="FIXED_AMOUNT">Baht amount off food</option>
                    <option value="FREE_DELIVERY">Free delivery</option>
                  </select>
                </div>
                {shopRewardType !== "FREE_DELIVERY" && (
                  <div className="space-y-2">
                    <Label htmlFor="shop-stamp-value">
                      {shopRewardType === "PERCENTAGE" ? "Percent" : "Baht amount"}
                    </Label>
                    <Input
                      id="shop-stamp-value"
                      type="text"
                      inputMode="decimal"
                      value={shopValueText}
                      onChange={(e) => setShopValueText(typedNumber(e.target.value, true))}
                      onBlur={() => {
                        if (shopValueText === "" || shopValueText === ".") setShopValueText("0");
                      }}
                    />
                  </div>
                )}
              </div>
              <Button onClick={saveShop} disabled={shopSaving}>
                {shopSaving ? "Saving..." : shopExists ? "Save shop stamp" : "Create shop stamp"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Shops with a custom stamp</CardTitle>
          <CardDescription>These shops keep their own stamp when the global settings change.</CardDescription>
        </CardHeader>
        <CardContent>
          {(program.customShops ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No shop has a custom stamp yet.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {(program.customShops ?? []).map((shop) => (
                <li key={shop.shopId} className="flex items-center justify-between gap-4">
                  <span>
                    {shopLabel(shop.shop, shop.shopId)} · {shop.stampLimit} stamps · {rewardLabel(shop.rewardType, shop.rewardValue)}
                    {shop.isActive ? "" : " · Off"}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void loadShopProgram({
                        label: shopLabel(shop.shop, shop.shopId),
                        value: String(shop.shopId),
                      })
                    }
                  >
                    Edit
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
