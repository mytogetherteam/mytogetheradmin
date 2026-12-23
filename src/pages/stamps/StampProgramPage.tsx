import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { stampService, StampProgram, StampRewardType } from "@/services/stampService";

const emptyProgram: StampProgram = {
  isActive: false,
  stampLimit: 6,
  rewardType: "PERCENTAGE",
  rewardValue: 0,
  customShops: [],
};

export default function StampProgramPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [program, setProgram] = useState<StampProgram>(emptyProgram);

  useEffect(() => {
    stampService
      .get()
      .then((next) => setProgram({ ...emptyProgram, ...next }))
      .catch((error) => toast.error(error?.message || "Could not load stamp settings"))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const saved = await stampService.update({
        isActive: program.isActive,
        stampLimit: program.stampLimit,
        rewardType: program.rewardType,
        rewardValue: program.rewardType === "FREE_DELIVERY" ? 0 : program.rewardValue,
      });
      setProgram({ ...program, ...saved });
      toast.success("Global stamp settings saved");
    } catch (error: any) {
      toast.error(error?.message || "Could not save stamp settings");
    } finally {
      setSaving(false);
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
                type="number"
                min={1}
                max={30}
                value={program.stampLimit}
                onChange={(e) => setProgram({ ...program, stampLimit: Number(e.target.value) || 1 })}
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
                  type="number"
                  min={0}
                  value={program.rewardValue}
                  onChange={(e) => setProgram({ ...program, rewardValue: Number(e.target.value) || 0 })}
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
          <CardTitle>Shops with a custom stamp</CardTitle>
          <CardDescription>These shops keep their own stamp when the global settings change.</CardDescription>
        </CardHeader>
        <CardContent>
          {(program.customShops ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No shop has created a custom stamp yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {(program.customShops ?? []).map((shop) => (
                <li key={shop.shopId}>
                  {shop.shop.nameEn} · {shop.stampLimit} stamps · {shop.rewardType}
                  {shop.rewardType === "FREE_DELIVERY" ? "" : ` ${shop.rewardValue}`}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
