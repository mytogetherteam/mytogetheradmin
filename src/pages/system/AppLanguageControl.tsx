import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImageIcon, Languages, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  languagePolicyService,
  LanguagePolicy,
  LanguageTarget,
} from "@/services/languagePolicyService";

const WELCOME_WIDTH = 1080;
const WELCOME_HEIGHT = 1920;
const WELCOME_MAX_BYTES = 2 * 1024 * 1024;

const emptyPolicy: LanguagePolicy = {
  customer: false,
  shop: false,
  website: false,
  welcomeImage: null,
};

async function readImageSize(file: File): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      const size = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return size;
    } catch {
      // Some browsers reject the orientation option. The image element below still reads the file.
    }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const size = { width: image.naturalWidth, height: image.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(size);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that picture"));
    };
    image.src = url;
  });
}

const targets: { key: LanguageTarget; title: string; detail: string }[] = [
  {
    key: "customer",
    title: "MyTogether app",
    detail: "Sets the customer app to Thai. People can change it again. Turning this off restores the language from before it was turned on.",
  },
  {
    key: "shop",
    title: "MyShop",
    detail: "Sets the shop app to Thai. People can change it again. Turning this off restores the language from before it was turned on.",
  },
  {
    key: "website",
    title: "Website",
    detail: "Sets mytogether.org to Thai. Pages without Thai text stay in English. Turning this off restores the language from before it was turned on.",
  },
];

export default function AppLanguageControl() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [policy, setPolicy] = useState<LanguagePolicy>(emptyPolicy);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    languagePolicyService
      .get()
      .then((next) => {
        if (!cancelled && next) setPolicy(next);
      })
      .catch(() => {
        if (!cancelled) toast.error("Failed to load the language switches");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const apply = async (
    payload: Partial<Record<LanguageTarget, boolean>>,
    success: string,
  ) => {
    setSaving(true);
    const previous = policy;
    setPolicy({ ...policy, ...payload });
    try {
      const next = await languagePolicyService.update(payload);
      setPolicy(next);
      toast.success(success);
    } catch (error) {
      console.error("Failed to update language policy:", error);
      setPolicy(previous);
      toast.error("Failed to update the language switch");
    } finally {
      setSaving(false);
    }
  };

  const clearFileInput = () => {
    if (fileInput.current) fileInput.current.value = "";
  };

  const onPickImage = async (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      clearFileInput();
      toast.error("Use a JPG, PNG, or WebP picture");
      return;
    }
    if (file.size > WELCOME_MAX_BYTES) {
      clearFileInput();
      toast.error("That picture is over 2 MB. Export it under 2 MB");
      return;
    }
    try {
      const size = await readImageSize(file);
      if (size.width < WELCOME_WIDTH || size.height < WELCOME_HEIGHT) {
        clearFileInput();
        toast.error(
          `This picture is ${size.width}×${size.height}. Upload ${WELCOME_WIDTH}×${WELCOME_HEIGHT} pixels.`,
        );
        return;
      }
    } catch {
      clearFileInput();
      toast.error("Could not read that picture");
      return;
    }

    setUploading(true);
    try {
      const next = await languagePolicyService.uploadWelcomeImage(file);
      setPolicy(next);
      toast.success("Language screen picture updated");
    } catch (error) {
      console.error("Failed to upload the language screen picture:", error);
      const message = error instanceof Error ? error.message : "Failed to upload the picture";
      toast.error(message);
    } finally {
      setUploading(false);
      clearFileInput();
    }
  };

  const onRemoveImage = async () => {
    setUploading(true);
    try {
      const next = await languagePolicyService.removeWelcomeImage();
      setPolicy(next);
      toast.success("Language screen is white again");
    } catch (error) {
      console.error("Failed to remove the language screen picture:", error);
      toast.error("Failed to remove the picture");
    } finally {
      setUploading(false);
    }
  };

  const allOn = policy.customer && policy.shop && policy.website;

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Languages className="h-6 w-6" />
        <div>
          <h1 className="text-2xl font-semibold">App Language</h1>
          <p className="text-sm text-muted-foreground">
            Set each app to Thai, or all of them at once. People can change the language again afterward. Turning a switch off restores the language from before it was turned on.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">All apps</CardTitle>
          <CardDescription>
            Open apps pick this up within a minute. A closed app picks it up the next time it opens.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{allOn ? "On for all" : "Not on for all"}</div>
                <div className="text-sm text-muted-foreground">
                  Turns MyTogether, MyShop, and the website together.
                </div>
              </div>
              <Switch
                checked={allOn}
                disabled={saving}
                onCheckedChange={(next) =>
                  apply(
                    { customer: next, shop: next, website: next },
                    next ? "All three are set to Thai" : "All three are back to the language from before the switch",
                  )
                }
                aria-label="Force Thai on all apps"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {!loading &&
        targets.map((target) => (
          <Card key={target.key}>
            <CardHeader>
              <CardTitle className="text-lg">{target.title}</CardTitle>
              <CardDescription>{target.detail}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between gap-4">
                <div className="font-medium">{policy[target.key] ? "On" : "Off"}</div>
                <Switch
                  checked={policy[target.key]}
                  disabled={saving}
                  onCheckedChange={(next) =>
                    apply(
                      { [target.key]: next } as Partial<Record<LanguageTarget, boolean>>,
                      next
                        ? `${target.title} is set to Thai`
                        : `${target.title} is back to the language from before the switch`,
                    )
                  }
                  aria-label={`Force Thai on ${target.title}`}
                />
              </div>
            </CardContent>
          </Card>
        ))}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ImageIcon className="h-5 w-5" />
            Language screen picture
          </CardTitle>
          <CardDescription>
            This is the background behind the language choices the first time someone opens the website. Leave it empty and the screen stays white.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-lg border bg-muted/40 p-4 text-sm">
            <p className="font-medium">Upload {WELCOME_WIDTH} × {WELCOME_HEIGHT} pixels.</p>
            <p className="mt-1 text-muted-foreground">
              Portrait JPG, PNG, or WebP, up to 2 MB. The picture fills the screen and is cropped at the edges on some phones. The three language buttons sit in a white panel in the center, so keep words and faces out of that middle band. A smaller file looks soft and gets rejected.
            </p>
          </div>

          <div className="mx-auto w-[180px]">
            <div className="relative aspect-[9/16] overflow-hidden rounded-[28px] border bg-white">
              {policy.welcomeImage ? (
                <img
                  src={policy.welcomeImage}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
              ) : null}
              <div className="absolute inset-0 flex items-center justify-center p-4">
                <div className="w-full space-y-1.5 rounded-2xl bg-white p-3 shadow-sm">
                  <div className="rounded-lg border py-1 text-center text-[11px]">ไทย</div>
                  <div className="rounded-lg border py-1 text-center text-[11px]">English</div>
                  <div className="rounded-lg border py-1 text-center text-[11px]">မြန်မာ</div>
                </div>
              </div>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">How it sits on a phone</p>
          </div>

          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => void onPickImage(event.target.files?.[0])}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={loading || uploading}
              onClick={() => fileInput.current?.click()}
            >
              {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {policy.welcomeImage ? "Replace picture" : "Upload picture"}
            </Button>
            {policy.welcomeImage ? (
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => void onRemoveImage()}
              >
                Remove picture
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
