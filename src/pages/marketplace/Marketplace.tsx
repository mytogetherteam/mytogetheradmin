import { useCallback, useEffect, useState } from "react";
import {
  lostFoundService,
  type LostFoundPost,
} from "@/services/lostFoundService";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { DataTablePagination } from "@/components/DataTablePagination";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Eye, Heart, MessageSquare, Search, Store, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { handleApiError } from "@/lib/error-utils";
import { resolveMediaUrl } from "@/lib/resolveMediaUrl";

function photoSrc(url?: string | null) {
  return resolveMediaUrl(url);
}

function priceLabel(price?: number) {
  if (price == null || !Number.isFinite(price) || price <= 0) return "—";
  const whole = price === Math.round(price);
  return `฿${whole ? price.toFixed(0) : price.toFixed(2)}`;
}

export default function Marketplace() {
  const [posts, setPosts] = useState<LostFoundPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<LostFoundPost | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await lostFoundService.getCases("MARKET", page, pageSize, query);
      const listings = data.content.filter((post) => post.postType === "MARKET");
      setPosts(listings);
      if (listings.length === data.content.length) {
        setTotalPages(Math.max(1, data.totalPages || 1));
        setTotalElements(data.totalElements ?? listings.length);
      } else {
        setTotalPages(1);
        setTotalElements(listings.length);
      }
    } catch (error) {
      handleApiError(error, "Failed to load marketplace posts");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await lostFoundService.deleteCase(deleteId);
      const removed = deleteId;
      const wasLastOnPage = posts.length === 1 && page > 0;
      setSelected((current) => (current?.id === removed ? null : current));
      toast.success("Listing removed");
      setDeleteId(null);
      if (wasLastOnPage) {
        setPage(page - 1);
      } else {
        await load();
      }
    } catch (error) {
      handleApiError(error, "Could not remove the listing");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Store className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-lg font-semibold md:text-2xl">Marketplace</h1>
          <p className="text-sm text-muted-foreground">
            Things customers posted for sale. Open a listing to see the photos, price, and description. Removing one deletes the photos and comments.
          </p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search description or seller"
          className="pl-9"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Listings</CardTitle>
          <CardDescription>
            {totalElements.toLocaleString()} {totalElements === 1 ? "post" : "posts"}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Photo</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Seller</TableHead>
                <TableHead>Posted</TableHead>
                <TableHead className="w-28">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                [...Array(5)].map((_, index) => (
                  <TableRow key={index}>
                    {[...Array(6)].map((__, cell) => (
                      <TableCell key={cell}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : posts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                    No marketplace posts yet.
                  </TableCell>
                </TableRow>
              ) : (
                posts.map((post) => (
                  <TableRow
                    key={post.id}
                    className="cursor-pointer"
                    onClick={() => setSelected(post)}
                  >
                    <TableCell>
                      {photoSrc(post.photos?.[0]) ? (
                        <img
                          src={photoSrc(post.photos?.[0])}
                          alt=""
                          className="h-12 w-12 rounded-md bg-muted object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-md bg-muted text-[10px] text-muted-foreground">
                          None
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="truncate text-sm font-medium">{post.title}</p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{post.description}</p>
                    </TableCell>
                    <TableCell className="text-sm font-medium">{priceLabel(post.price)}</TableCell>
                    <TableCell className="text-sm">{post.postedBy}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(post.createdAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          title="View listing"
                          onClick={() => setSelected(post)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          title="Remove listing"
                          onClick={() => setDeleteId(post.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <DataTablePagination
        currentPage={page + 1}
        totalPages={totalPages}
        totalItems={totalElements}
        pageSize={pageSize}
        onPageChange={(next) => setPage(next - 1)}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(0);
        }}
      />

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.title || "Marketplace post"}</DialogTitle>
                <DialogDescription>
                  {selected.postedBy} ·{" "}
                  {new Date(selected.createdAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{priceLabel(selected.price)}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Heart className="h-3.5 w-3.5" /> {selected.likeCount ?? 0}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <MessageSquare className="h-3.5 w-3.5" /> {selected.commentCount ?? 0}
                  </span>
                </div>
                {selected.photos && selected.photos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    {selected.photos.map((url, index) => {
                      const src = photoSrc(url);
                      if (!src) return null;
                      return (
                      <button
                        key={`${url}-${index}`}
                        type="button"
                        className="overflow-hidden rounded-lg border bg-muted"
                        onClick={() => setPreviewImage(src)}
                      >
                        <img src={src} alt="" className="h-48 w-full object-contain" />
                      </button>
                      );
                    })}
                  </div>
                ) : null}
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{selected.description}</p>
                {selected.phoneNumber ? (
                  <p className="text-sm text-muted-foreground">Phone {selected.phoneNumber}</p>
                ) : null}
              </div>
              <DialogFooter>
                <Button
                  variant="destructive"
                  onClick={() => setDeleteId(selected.id)}
                >
                  Remove listing
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Photo</DialogTitle>
          </DialogHeader>
          {previewImage ? (
            <img src={previewImage} alt="" className="max-h-[70vh] w-full object-contain" />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && !deleting && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove this listing?</DialogTitle>
            <DialogDescription>
              The photos and comments are deleted with it. People will no longer see the post.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={deleting} onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={() => void confirmDelete()}>
              {deleting ? "Removing…" : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
