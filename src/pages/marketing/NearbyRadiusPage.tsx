import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, MapPin, Save } from "lucide-react";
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
import { handleApiError } from "@/lib/error-utils";
import { nearbyRadiusService } from "@/services/nearbyRadiusService";

export default function NearbyRadiusPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [radiusKm, setRadiusKm] = useState("10");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await nearbyRadiusService.get();
      setRadiusKm(String(data.radiusKm ?? 10));
    } catch (error) {
      handleApiError(error, "Could not load the around-the-shop distance");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    const value = Number(radiusKm);
    if (!Number.isFinite(value) || value < 1 || value > 100) {
      toast.error("Enter a distance from 1 to 100 km.");
      return;
    }
    setSaving(true);
    try {
      const data = await nearbyRadiusService.update(value);
      setRadiusKm(String(data.radiusKm));
      toast.success("Around-the-shop distance saved.");
    } catch (error) {
      handleApiError(error, "Could not save the distance");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Around the shop</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          One distance for flash dishes and new coupon notices. The default is 10 km.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5" />
            Distance around each shop
          </CardTitle>
          <CardDescription>
            Flash drops and flash sales on Home and Food only include shops inside
            this distance. A new public coupon notifies customers whose saved
            location is inside this distance of that shop. Referral-only and
            grant-only coupons are not announced.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nearby-radius">Kilometers</Label>
            <Input
              id="nearby-radius"
              type="number"
              min={1}
              max={100}
              step={0.5}
              value={radiusKm}
              disabled={loading || saving}
              onChange={(event) => setRadiusKm(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">From 1 to 100 km.</p>
          </div>
          <Button onClick={() => void save()} disabled={loading || saving}>
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
