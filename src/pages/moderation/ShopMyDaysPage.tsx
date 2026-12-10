import { useCallback, useEffect, useRef, useState } from "react";
import { ImageIcon, Loader2, Plus, RefreshCw, Upload, X } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { ShopSelect } from "@/components/ShopSelect";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { handleApiError } from "@/lib/error-utils";
import { resolveMediaUrl } from "@/lib/resolveMediaUrl";
import { AdminMyDay, myDaysService } from "@/services/myDaysService";

const MAX_STORY_PHOTOS = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

type LocalStoryPhoto = {
  id: string;
  file: File;
  previewUrl: string;
};

export default function ShopMyDaysPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<AdminMyDay[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [filterShopId, setFilterShopId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminMyDay | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [targetShopId, setTargetShopId] = useState<number | null>(null);
  const [durationHours, setDurationHours] = useState("24");
  const [localPhotos, setLocalPhotos] = useState<LocalStoryPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const localPhotosRef = useRef<LocalStoryPhoto[]>([]);

  useEffect(() => {
    localPhotosRef.current = localPhotos;
  }, [localPhotos]);

  useEffect(() => {
    return () => {
      localPhotosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await myDaysService.list(
        page,
        24,
        filterShopId ?? undefined,
      );
      if (result.items.length === 0 && result.page > 1) {
        setPage(result.page - 1);
        return;
      }
      setItems(result.items);
      setTotal(result.total);
      setPageSize(result.pageSize || 24);
    } catch (error) {
      handleApiError(error, "Failed to load shop stories");
    } finally {
      setLoading(false);
    }
  }, [page, filterShopId]);

  useEffect(() => {
    void load();
  }, [load]);

  const clearLocalPhotos = () => {
    setLocalPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      return [];
    });
  };

  const handleSelectFiles = (fileList: FileList | null) => {
    if (!fileList?.length) return;

    const remainingSlots = MAX_STORY_PHOTOS - localPhotos.length;
    if (remainingSlots <= 0) {
      toast.error(`Maximum ${MAX_STORY_PHOTOS} photos per upload.`);
      return;
    }

    const accepted: LocalStoryPhoto[] = [];
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith("image/")) {
        toast.error(`Skipped "${file.name}": only image files are allowed.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`Skipped "${file.name}": image exceeds 10 MB limit.`);
        continue;
      }
      if (accepted.length >= remainingSlots) {
        toast.error(`Only ${MAX_STORY_PHOTOS} photos can be uploaded at once.`);
        break;
      }
      accepted.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (accepted.length > 0) {
      setLocalPhotos((prev) => [...prev, ...accepted]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeLocalPhoto = (photoId: string) => {
    setLocalPhotos((prev) => {
      const target = prev.find((p) => p.id === photoId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== photoId);
    });
  };

  const handlePublishStories = async () => {
    if (!targetShopId) {
      toast.error("Please select a restaurant.");
      return;
    }
    if (localPhotos.length === 0) {
      toast.error("Please select at least one story photo.");
      return;
    }

    setUploading(true);
    try {
      const res = await myDaysService.create(
        targetShopId,
        localPhotos.map((p) => p.file),
        Number(durationHours) || 24,
      );
      toast.success(
        `${res.count} story ${res.count === 1 ? "post" : "posts"} published.`,
      );
      clearLocalPhotos();
      setTargetShopId(null);
      setDurationHours("24");
      setCreateOpen(false);
      setPage(1);
      await load();
    } catch (error) {
      handleApiError(error, "Failed to publish stories");
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    try {
      await myDaysService.remove(pendingDelete.id);
      toast.success("Story taken down");
      setPendingDelete(null);
      await load();
    } catch (error) {
      handleApiError(error, "Failed to take down the story");
    } finally {
      setBusyId(null);
    }
  };

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
            <ImageIcon className="h-6 w-6" />
            Shop Story Posts (MyDays)
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Post multiple story photos on behalf of any restaurant (SuperAdmin
            only) or take down active stories from the customer app.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Post Story
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">Active Stories</CardTitle>
              <CardDescription>
                Stories currently visible in the MyTogether app.
              </CardDescription>
            </div>
            <div className="w-full sm:w-72">
              <ShopSelect
                placeholder="Filter by restaurant..."
                onSelect={(id) => {
                  setFilterShopId(id);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading && items.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading…
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-md border py-16 text-center text-sm text-muted-foreground">
              No active story photos right now.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((item) => {
                const src = resolveMediaUrl(item.imageUrl);
                return (
                  <Card key={item.id} className="overflow-hidden">
                    <div className="aspect-square bg-muted">
                      {src ? (
                        <img
                          src={src}
                          alt={item.shopName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                          No image
                        </div>
                      )}
                    </div>
                    <CardContent className="space-y-3 p-4">
                      <div>
                        <div className="font-medium">{item.shopName}</div>
                        <div className="text-xs text-muted-foreground">
                          Posted {new Date(item.createdAt).toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Expires {new Date(item.expiresAt).toLocaleString()}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="w-full"
                        disabled={busyId === item.id}
                        onClick={() => setPendingDelete(item)}
                      >
                        Take down
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>{total === 0 ? "0 stories" : `${from}–${to} of ${total}`}</span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= lastPage || loading}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!uploading) {
            setCreateOpen(open);
            if (!open) {
              clearLocalPhotos();
              setTargetShopId(null);
            }
          }
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Post Story for Restaurant</DialogTitle>
            <DialogDescription>
              Select a restaurant and upload up to {MAX_STORY_PHOTOS} photos.
              Each photo publishes as a story on the MyTogether app.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Restaurant *</Label>
              <ShopSelect
                placeholder="Search and select restaurant..."
                onSelect={setTargetShopId}
              />
            </div>

            <div className="space-y-2">
              <Label>Visibility Duration</Label>
              <Select value={durationHours} onValueChange={setDurationHours}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24">24 hours (Default)</SelectItem>
                  <SelectItem value="48">48 hours (2 days)</SelectItem>
                  <SelectItem value="72">72 hours (3 days)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Story Photos * (Images only, max {MAX_STORY_PHOTOS})</Label>
                <span className="text-xs text-muted-foreground">
                  {localPhotos.length} / {MAX_STORY_PHOTOS} selected
                </span>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-5 hover:bg-muted/50">
                <Upload className="mb-2 h-6 w-6 text-muted-foreground" />
                <span className="text-sm font-medium">
                  Click to choose multiple images
                </span>
                <span className="text-xs text-muted-foreground mt-1">
                  JPG, PNG, WEBP, HEIC (up to 10 MB per photo)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleSelectFiles(e.target.files)}
                />
              </label>

              {localPhotos.length > 0 && (
                <div className="grid grid-cols-3 gap-2 pt-2 sm:grid-cols-4">
                  {localPhotos.map((photo) => (
                    <div
                      key={photo.id}
                      className="relative aspect-square overflow-hidden rounded-md border bg-muted"
                    >
                      <img
                        src={photo.previewUrl}
                        alt={photo.file.name}
                        className="h-full w-full object-cover"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute right-1 top-1 h-6 w-6"
                        onClick={() => removeLocalPhoto(photo.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => {
                clearLocalPhotos();
                setTargetShopId(null);
                setCreateOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={uploading || !targetShopId || localPhotos.length === 0}
              onClick={() => void handlePublishStories()}
            >
              {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Publish {localPhotos.length > 0 ? `(${localPhotos.length})` : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Take down this story?"
        description={
          pendingDelete
            ? `${pendingDelete.shopName}'s story will be removed from the app.`
            : "This story will be removed from the app."
        }
        confirmText="Take down"
        variant="destructive"
        onConfirm={remove}
      />
    </div>
  );
}
