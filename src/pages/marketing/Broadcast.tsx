import { useState, useCallback, useEffect, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { manageUsersService } from "@/services/manageUsersService";
import { ShopService } from "@/services/shopService";
import {
  useBroadcastHistory,
  useSendBroadcastMutation,
  useDeleteBroadcastMutation,
} from "@/hooks/broadcast/useBroadcast";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { BroadcastGroupsDialog } from "./BroadcastGroupsDialog";
import { BroadcastConfirmDialog } from "./BroadcastConfirmDialog";
import { BroadcastService, type BroadcastAudience } from "@/services/broadcastService";
import { districtService } from "@/services/districtService";
import { cityService } from "@/services/cityService";
import { AsyncSelectField } from "@/components/common/AsyncSelectField";
import {
  broadcastFormSchema,
  type BroadcastFormValues,
} from "@/schemas/broadcast.schema";
import { InfiniteSearchableSelect } from "@/components/ui/infinite-searchable-select";
import { InfiniteSearchableMultiSelect } from "@/components/ui/infinite-searchable-multi-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Megaphone,
  Send,
  History,
  Users,
  Store,
  Building2,
  User as UserIcon,
  UserCog,
  ImagePlus,
  X,
  Trash2,
  Clock,
  MapPin,
} from "lucide-react";
import { SortableTableHead } from "@/components/SortableTableHead";
import { SortConfig, toggleSort, sortData } from "@/lib/sort-utils";
import { DataTablePagination } from "@/components/DataTablePagination";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

const AUDIENCE_OPTIONS: {
  value: BroadcastAudience;
  label: string;
  icon: typeof Users;
}[] = [
    { value: "ALL", label: "Everyone", icon: Megaphone },
    { value: "USERS", label: "All Users", icon: Users },
    { value: "SHOP_ADMINS", label: "Shop Admins", icon: Store },
    { value: "OPERATION_ADMINS", label: "Operation Admins", icon: UserCog },
    { value: "SINGLE_USER", label: "Single User", icon: UserIcon },
    { value: "SINGLE_SHOP", label: "Single Shop", icon: Building2 },
    { value: "MULTI_USER", label: "Selected Users", icon: Users },
    { value: "MULTI_SHOP", label: "Selected Shops", icon: Store },
    { value: "AREA", label: "Users in an area", icon: MapPin },
    { value: "SHOP_RADIUS", label: "Around a shop", icon: MapPin },
  ];

const AUDIENCE_BADGE: Record<BroadcastAudience, string> = {
  ALL: "text-amber-600 bg-amber-50 border-amber-100",
  USERS: "text-blue-600 bg-blue-50 border-blue-100",
  SHOP_ADMINS: "text-purple-600 bg-purple-50 border-purple-100",
  OPERATION_ADMINS: "text-emerald-600 bg-emerald-50 border-emerald-100",
  SINGLE_USER: "text-slate-600 bg-slate-50 border-slate-100",
  SINGLE_SHOP: "text-rose-600 bg-rose-50 border-rose-100",
  MULTI_USER: "text-cyan-600 bg-cyan-50 border-cyan-100",
  MULTI_SHOP: "text-orange-600 bg-orange-50 border-orange-100",
  AREA: "text-teal-700 bg-teal-50 border-teal-100",
  SHOP_RADIUS: "text-pink-700 bg-pink-50 border-pink-100",
  USER_GROUP: "text-sky-600 bg-sky-50 border-sky-100",
  SHOP_GROUP: "text-indigo-600 bg-indigo-50 border-indigo-100",
};

const audienceLabel = (audience: BroadcastAudience) =>
  AUDIENCE_OPTIONS.find((o) => o.value === audience)?.label ?? audience;

const RADIUS_OPTIONS: { value: NonNullable<BroadcastFormValues["radiusMode"]>; label: string }[] = [
  { value: "district", label: "Whole district" },
  { value: "5", label: "5 km" },
  { value: "10", label: "10 km" },
  { value: "15", label: "15 km" },
  { value: "20", label: "20 km" },
  { value: "custom", label: "Custom" },
];

function areaRadiusKm(
  mode?: BroadcastFormValues["radiusMode"],
  custom?: number,
): number | undefined {
  if (!mode || mode === "district") return undefined;
  if (mode === "custom") {
    if (custom == null || Number.isNaN(custom)) return undefined;
    return custom;
  }
  const n = Number(mode);
  return Number.isFinite(n) ? n : undefined;
}

function toIso(local: string): string {
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

function datetimeLocalMin(): string {
  const d = new Date(Date.now() + 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export default function Broadcast() {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);

  const form = useForm<BroadcastFormValues>({
    resolver: zodResolver(broadcastFormSchema),
    defaultValues: {
      audience: "ALL",
      title: "",
      message: "",
      targetUserId: undefined,
      targetShopId: undefined,
      targetUserIds: undefined,
      targetShopIds: undefined,
      targetDistrictIds: undefined,
      radiusMode: "district",
      customRadiusKm: undefined,
      shopRadiusKm: 6,
      imageLayout: "CARD",
      sendMode: "now",
      scheduledAt: "",
    },
  });
  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = form;
  const audience = watch("audience");
  const sendMode = watch("sendMode");
  const radiusMode = watch("radiusMode");
  const customRadiusKm = watch("customRadiusKm");
  const shopRadiusKm = watch("shopRadiusKm");
  const targetShopId = watch("targetShopId");
  const imageLayout = watch("imageLayout");
  const targetDistrictIds = watch("targetDistrictIds");

  const [selectedUserData, setSelectedUserData] = useState<{
    label: string;
    value: string;
  } | null>(null);
  const [selectedShopData, setSelectedShopData] = useState<{
    label: string;
    value: string;
  } | null>(null);
  // Ad-hoc multi-select lists (MULTI_USER / MULTI_SHOP). Chips are kept in local
  // state for their labels; the form holds the id arrays for validation/submit.
  const [selectedUsers, setSelectedUsers] = useState<
    { label: string; value: string }[]
  >([]);
  const [selectedShops, setSelectedShops] = useState<
    { label: string; value: string }[]
  >([]);
  const [selectedDistricts, setSelectedDistricts] = useState<
    { label: string; value: string }[]
  >([]);
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const districtLabels = useRef<Record<string, string>>({});
  const [areaCount, setAreaCount] = useState<number | null>(null);
  const [areaCountError, setAreaCountError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const { data, isPending: loading } = useBroadcastHistory(page, pageSize);
  const { mutateAsync: sendBroadcast, isPending: sending } =
    useSendBroadcastMutation();
  const { mutate: deleteBroadcast, isPending: deleting } =
    useDeleteBroadcastMutation();

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id: number;
    title: string;
  }>({ open: false, id: 0, title: "" });
  const [pendingBroadcast, setPendingBroadcast] =
    useState<BroadcastFormValues | null>(null);

  const handleDeleteConfirm = () => {
    deleteBroadcast(deleteDialog.id, {
      onSuccess: () => setDeleteDialog({ open: false, id: 0, title: "" }),
    });
  };

  const history = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const sortedHistory = sortData(history, sortConfig);

  const fetchUserData = useCallback(
    async (p: number, size: number, search: string) => {
      const res = await manageUsersService.getManageUsers({
        page: p,
        size,
        search,
        accountType: "user",
      });
      return {
        content: (res?.content || []).map((u) => ({
          label: u.name || u.email || u.username || `User #${u.id}`,
          value: String(u.id),
        })),
        last: res ? p >= (res.totalPages ?? 1) : true,
      };
    },
    [],
  );

  // Shops are loaded from the admin shop-profile endpoint (1-based, hence
  // startPage={1} on the select below).
  const fetchShopData = useCallback(
    async (p: number, size: number, search: string) => {
      const res = await ShopService.getAdminShopProfiles(p, size, search);
      return {
        content: (res?.content || []).map((s) => ({
          label: s.nameEn || s.nameMm || s.nameTh || `Shop #${s.id}`,
          value: String(s.id),
        })),
        last: res ? p >= (res.totalPages ?? 1) : true,
      };
    },
    [],
  );

  const fetchCityOptions = useCallback(
    async (page: number, size: number, search?: string) => {
      const res = await cityService.getCities({
        page,
        size,
        search: search || "",
      });
      return {
        data: (res?.content || []).map((c) => ({
          label: c.nameEn,
          value: String(c.id),
        })),
        totalCount: res?.totalElements ?? 0,
      };
    },
    [],
  );

  const fetchDistrictOptions = useCallback(
    async (page: number, size: number, search?: string) => {
      if (!selectedCityId) return { data: [], totalCount: 0 };
      const res = await districtService.getDistricts({
        page,
        size,
        search: search || "",
        cityId: selectedCityId,
      });
      const data = (res?.content || []).map((d) => {
        const label = d.nameEn || d.nameMm || `District #${d.id}`;
        districtLabels.current[String(d.id)] = label;
        return { label, value: String(d.id) };
      });
      return { data, totalCount: res?.totalElements ?? data.length };
    },
    [selectedCityId],
  );

  const districtKey = (targetDistrictIds ?? []).join(",");
  useEffect(() => {
    const districtIds = districtKey
      ? districtKey.split(",").map((id) => Number(id)).filter((id) => id > 0)
      : [];
    if (audience !== "AREA") return;
    if (districtIds.length === 0) {
      setAreaCount(null);
      setAreaCountError(null);
      return;
    }
    const radiusKm = areaRadiusKm(radiusMode, customRadiusKm);
    if (radiusMode === "custom" && (radiusKm == null || radiusKm < 1 || radiusKm > 100)) {
      setAreaCount(null);
      setAreaCountError(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      BroadcastService.previewArea({ districtIds, radiusKm })
        .then((res) => {
          if (cancelled) return;
          setAreaCount(res?.count ?? 0);
          setAreaCountError(null);
        })
        .catch(() => {
          if (cancelled) return;
          setAreaCount(null);
          setAreaCountError("Could not count users in this area.");
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [audience, districtKey, radiusMode, customRadiusKm]);

  useEffect(() => {
    if (audience !== "SHOP_RADIUS") return;
    if (!targetShopId) {
      setAreaCount(null);
      setAreaCountError(null);
      return;
    }
    const km = shopRadiusKm ?? 6;
    if (!Number.isInteger(km) || km < 1 || km > 100) {
      setAreaCount(null);
      setAreaCountError(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      BroadcastService.previewShopRadius({ shopId: targetShopId, radiusKm: km })
        .then((res) => {
          if (cancelled) return;
          setAreaCount(res?.count ?? 0);
          setAreaCountError(null);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setAreaCount(null);
          setAreaCountError(
            err instanceof Error && err.message
              ? err.message
              : "Could not count users around this shop.",
          );
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [audience, targetShopId, shopRadiusKm]);

  const handleSort = (key: string) => setSortConfig(toggleSort(sortConfig, key));

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5MB or smaller");
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const onSubmit = (values: BroadcastFormValues) => {
    setPendingBroadcast(values);
  };

  const resetCompose = () => {
    reset();
    setSelectedUserData(null);
    setSelectedShopData(null);
    setSelectedUsers([]);
    setSelectedShops([]);
    setSelectedDistricts([]);
    setSelectedCityId(null);
    setAreaCount(null);
    setAreaCountError(null);
    clearImage();
    setPage(0);
    setPendingBroadcast(null);
  };

  const handleConfirmSend = async () => {
    if (!pendingBroadcast) return;
    await sendBroadcast({
      audience: pendingBroadcast.audience,
      title: pendingBroadcast.title,
      message: pendingBroadcast.message,
      targetUserId: pendingBroadcast.targetUserId,
      targetShopId: pendingBroadcast.targetShopId,
      targetUserIds: pendingBroadcast.targetUserIds,
      targetShopIds: pendingBroadcast.targetShopIds,
      targetDistrictIds: pendingBroadcast.targetDistrictIds,
      radiusKm:
        pendingBroadcast.audience === "SHOP_RADIUS"
          ? (pendingBroadcast.shopRadiusKm ?? 6)
          : areaRadiusKm(
              pendingBroadcast.radiusMode,
              pendingBroadcast.customRadiusKm,
            ),
      imageLayout:
        imageFile && pendingBroadcast.imageLayout === "FULL" ? "FULL" : "CARD",
      image: imageFile,
      scheduledAt:
        pendingBroadcast.sendMode === "schedule" && pendingBroadcast.scheduledAt
          ? toIso(pendingBroadcast.scheduledAt)
          : undefined,
    });
    resetCompose();
  };

  const pendingAudienceDetail = (() => {
    if (!pendingBroadcast) return undefined;
    if (pendingBroadcast.audience === "SINGLE_USER") {
      return selectedUserData?.label ? `(${selectedUserData.label})` : undefined;
    }
    if (pendingBroadcast.audience === "MULTI_USER") {
      return selectedUsers.length ? `(${selectedUsers.length} users)` : undefined;
    }
    if (pendingBroadcast.audience === "MULTI_SHOP") {
      return selectedShops.length ? `(${selectedShops.length} shops)` : undefined;
    }
    if (
      pendingBroadcast.audience === "SINGLE_SHOP" ||
      pendingBroadcast.audience === "SHOP_RADIUS"
    ) {
      const shop = selectedShopData?.label ? selectedShopData.label : undefined;
      if (pendingBroadcast.audience === "SHOP_RADIUS") {
        const km = pendingBroadcast.shopRadiusKm ?? 6;
        const people = areaCount == null ? "" : ` · ${areaCount} users`;
        return shop ? `(${shop} · ${km} km${people})` : undefined;
      }
      return shop ? `(${shop})` : undefined;
    }
    if (pendingBroadcast.audience === "AREA") {
      const names = selectedDistricts.map((d) => d.label).join(", ");
      const km = areaRadiusKm(
        pendingBroadcast.radiusMode,
        pendingBroadcast.customRadiusKm,
      );
      const distance = km == null ? "whole district" : `${km} km`;
      const people = areaCount == null ? "" : ` · ${areaCount} users`;
      return names ? `(${names} · ${distance}${people})` : undefined;
    }
    return undefined;
  })();

  const pendingWhenLabel =
    pendingBroadcast?.sendMode === "schedule" && pendingBroadcast.scheduledAt
      ? new Date(pendingBroadcast.scheduledAt).toLocaleString()
      : "Send now";

  return (
    <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary md:h-12 md:w-12">
              <Megaphone className="h-5 w-5 md:h-6 md:w-6" />
            </div>
            <div>
              <h1 className="text-lg font-semibold md:text-2xl">Push Broadcast</h1>
              <p className="text-sm text-muted-foreground">
                Send push notifications across your platform
              </p>
            </div>
          </div>
          <BroadcastGroupsDialog />
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compose Section */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Send className="h-4 w-4" /> Compose Announcement
            </CardTitle>
            <CardDescription>
              Send a push notification to a chosen audience. Mass sends require
              confirmation so Everyone / All Users / Shop Admins cannot go out
              by mistake.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Target Audience
                </label>
                <Controller
                  control={control}
                  name="audience"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v: BroadcastAudience) => {
                        field.onChange(v);
                        // Reset the target ids + their displayed selection when
                        // switching audience so a stale id can't be submitted.
                        setValue("targetUserId", undefined);
                        setValue("targetShopId", undefined);
                        setValue("targetUserIds", undefined);
                        setValue("targetShopIds", undefined);
                        setValue("targetDistrictIds", undefined);
                        setValue("radiusMode", "district");
                        setValue("customRadiusKm", undefined);
                        if (v === "SHOP_RADIUS") setValue("shopRadiusKm", 6);
                        setSelectedUserData(null);
                        setSelectedShopData(null);
                        setSelectedUsers([]);
                        setSelectedShops([]);
                        setSelectedDistricts([]);
                        setSelectedCityId(null);
                        setAreaCount(null);
                        setAreaCountError(null);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AUDIENCE_OPTIONS.map(({ value, label, icon: Icon }) => (
                          <SelectItem key={value} value={value}>
                            <div className="flex items-center gap-2">
                              <Icon className="h-4 w-4" /> <span>{label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {audience === "SINGLE_USER" && (
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Select User
                  </label>
                  <InfiniteSearchableSelect
                    fetchData={fetchUserData}
                    startPage={1}
                    valueKey="value"
                    labelKey="label"
                    selectedValue={selectedUserData}
                    onChange={(item) => {
                      const picked = item as {
                        label: string;
                        value: string;
                      } | null;
                      setSelectedUserData(picked);
                      setValue(
                        "targetUserId",
                        picked ? Number(picked.value) : undefined,
                        { shouldValidate: true },
                      );
                    }}
                    placeholder="Search user..."
                  />
                  {errors.targetUserId ? (
                    <p className="text-sm text-destructive">
                      {errors.targetUserId.message}
                    </p>
                  ) : null}
                </div>
              )}

              {audience === "MULTI_USER" && (
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Select Users
                  </label>
                  <InfiniteSearchableMultiSelect
                    fetchData={fetchUserData}
                    startPage={1}
                    valueKey="value"
                    labelKey="label"
                    selectedValues={selectedUsers}
                    onChange={(items) => {
                      const picked = items as {
                        label: string;
                        value: string;
                      }[];
                      setSelectedUsers(picked);
                      setValue(
                        "targetUserIds",
                        picked.length
                          ? picked.map((u) => Number(u.value))
                          : undefined,
                        { shouldValidate: true },
                      );
                    }}
                    placeholder="Search and add users..."
                  />
                  {selectedUsers.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedUsers.map((u) => (
                        <Badge
                          key={u.value}
                          variant="secondary"
                          className="gap-1 pr-1"
                        >
                          {u.label}
                          <button
                            type="button"
                            aria-label={`Remove ${u.label}`}
                            className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                            onClick={() => {
                              const next = selectedUsers.filter(
                                (x) => x.value !== u.value,
                              );
                              setSelectedUsers(next);
                              setValue(
                                "targetUserIds",
                                next.length
                                  ? next.map((x) => Number(x.value))
                                  : undefined,
                                { shouldValidate: true },
                              );
                            }}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                  {errors.targetUserIds ? (
                    <p className="text-sm text-destructive">
                      {errors.targetUserIds.message}
                    </p>
                  ) : null}
                </div>
              )}

              {audience === "MULTI_SHOP" && (
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Select Shops
                  </label>
                  <InfiniteSearchableMultiSelect
                    fetchData={fetchShopData}
                    startPage={1}
                    valueKey="value"
                    labelKey="label"
                    selectedValues={selectedShops}
                    onChange={(items) => {
                      const picked = items as {
                        label: string;
                        value: string;
                      }[];
                      setSelectedShops(picked);
                      setValue(
                        "targetShopIds",
                        picked.length
                          ? picked.map((s) => Number(s.value))
                          : undefined,
                        { shouldValidate: true },
                      );
                    }}
                    placeholder="Search and add shops..."
                  />
                  {selectedShops.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedShops.map((s) => (
                        <Badge
                          key={s.value}
                          variant="secondary"
                          className="gap-1 pr-1"
                        >
                          {s.label}
                          <button
                            type="button"
                            aria-label={`Remove ${s.label}`}
                            className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                            onClick={() => {
                              const next = selectedShops.filter(
                                (x) => x.value !== s.value,
                              );
                              setSelectedShops(next);
                              setValue(
                                "targetShopIds",
                                next.length
                                  ? next.map((x) => Number(x.value))
                                  : undefined,
                                { shouldValidate: true },
                              );
                            }}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                  {errors.targetShopIds ? (
                    <p className="text-sm text-destructive">
                      {errors.targetShopIds.message}
                    </p>
                  ) : null}
                </div>
              )}

              {(audience === "SINGLE_SHOP" || audience === "SHOP_RADIUS") && (
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Select Shop
                  </label>
                  <InfiniteSearchableSelect
                    fetchData={fetchShopData}
                    startPage={1}
                    valueKey="value"
                    labelKey="label"
                    selectedValue={selectedShopData}
                    onChange={(item) => {
                      const picked = item as {
                        label: string;
                        value: string;
                      } | null;
                      setSelectedShopData(picked);
                      setValue(
                        "targetShopId",
                        picked ? Number(picked.value) : undefined,
                        { shouldValidate: true },
                      );
                    }}
                    placeholder="Search shop..."
                  />
                  {errors.targetShopId ? (
                    <p className="text-sm text-destructive">
                      {errors.targetShopId.message}
                    </p>
                  ) : null}
                </div>
              )}

              {audience === "SHOP_RADIUS" && (
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Distance from the shop
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    aria-invalid={Boolean(errors.shopRadiusKm)}
                    {...register("shopRadiusKm", { valueAsNumber: true })}
                  />
                  {errors.shopRadiusKm ? (
                    <p className="text-sm text-destructive">
                      {errors.shopRadiusKm.message}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      People whose phone reported GPS within this many kilometres
                      of the shop’s latitude and longitude in the last 7 days.
                      Saved addresses are not used. Default is 6 km.
                    </p>
                  )}
                  {areaCount != null && (
                    <p className="text-sm font-medium">
                      {areaCount.toLocaleString()} {areaCount === 1 ? "user" : "users"} will receive this
                    </p>
                  )}
                  {areaCountError ? (
                    <p className="text-sm text-destructive">{areaCountError}</p>
                  ) : null}
                </div>
              )}

              {audience === "AREA" && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      City
                    </label>
                    <AsyncSelectField
                      label="City"
                      hideLabel
                      fetchFunction={fetchCityOptions}
                      value={selectedCityId ? String(selectedCityId) : ""}
                      onValueChange={(val) => {
                        const id = Number(val);
                        setSelectedCityId(Number.isFinite(id) && id > 0 ? id : null);
                        setSelectedDistricts([]);
                        setValue("targetDistrictIds", undefined, {
                          shouldValidate: true,
                        });
                      }}
                      placeholder="Search city..."
                      emptyTriggerLabel="Choose a city"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      District
                    </label>
                    <AsyncSelectField
                      key={selectedCityId ?? "no-city"}
                      multiple
                      label="District"
                      hideLabel
                      disabled={!selectedCityId}
                      fetchFunction={fetchDistrictOptions}
                      value={selectedDistricts.map((d) => d.value)}
                      initialValues={selectedDistricts}
                      onValueChange={(ids) => {
                        const picked = ids.map((id) => ({
                          value: id,
                          label: districtLabels.current[id] || `District #${id}`,
                        }));
                        setSelectedDistricts(picked);
                        setValue(
                          "targetDistrictIds",
                          picked.length
                            ? picked.map((d) => Number(d.value))
                            : undefined,
                          { shouldValidate: true },
                        );
                      }}
                      placeholder="Search district..."
                    />
                    {!selectedCityId ? (
                      <p className="text-xs text-muted-foreground">
                        Choose a city first, then choose one or more districts.
                      </p>
                    ) : null}
                    {errors.targetDistrictIds ? (
                      <p className="text-sm text-destructive">
                        {errors.targetDistrictIds.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Distance from district centre
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {RADIUS_OPTIONS.map((option) => (
                        <Button
                          key={option.value}
                          type="button"
                          size="sm"
                          variant={radiusMode === option.value ? "default" : "outline"}
                          onClick={() =>
                            setValue("radiusMode", option.value, {
                              shouldValidate: true,
                            })
                          }
                        >
                          {option.label}
                        </Button>
                      ))}
                    </div>
                    {radiusMode === "custom" && (
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        step={1}
                        placeholder="Kilometres (1–100)"
                        aria-invalid={Boolean(errors.customRadiusKm)}
                        {...register("customRadiusKm", { valueAsNumber: true })}
                      />
                    )}
                    {errors.customRadiusKm ? (
                      <p className="text-sm text-destructive">
                        {errors.customRadiusKm.message}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Whole district uses each person’s current location.
                        A distance keeps only people within that many kilometres
                        of the district centre. People with no saved location
                        are not included.
                      </p>
                    )}
                    {areaCount != null && (
                      <p className="text-sm font-medium">
                        {areaCount.toLocaleString()} {areaCount === 1 ? "user" : "users"} will receive this
                      </p>
                    )}
                    {areaCountError ? (
                      <p className="text-sm text-destructive">{areaCountError}</p>
                    ) : null}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Notification Title
                </label>
                <Input
                  placeholder="Enter title..."
                  maxLength={200}
                  aria-invalid={Boolean(errors.title)}
                  {...register("title")}
                />
                {errors.title ? (
                  <p className="text-sm text-destructive">
                    {errors.title.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Message Body{" "}
                  <span className="normal-case text-[10px] text-muted-foreground/70">
                    (optional)
                  </span>
                </label>
                <Textarea
                  placeholder="Enter message content..."
                  className="min-h-[120px]"
                  maxLength={2000}
                  aria-invalid={Boolean(errors.message)}
                  {...register("message")}
                />
                {errors.message ? (
                  <p className="text-sm text-destructive">
                    {errors.message.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Image{" "}
                  <span className="normal-case text-[10px] text-muted-foreground/70">
                    (optional)
                  </span>
                </label>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                />
                {imagePreview ? (
                  <div className="relative w-full overflow-hidden rounded-md border">
                    <img
                      src={imagePreview}
                      alt="Announcement preview"
                      className={
                        imageLayout === "FULL"
                          ? "max-h-72 w-full bg-muted object-contain"
                          : "max-h-48 w-full object-cover"
                      }
                    />
                    <button
                      type="button"
                      onClick={clearImage}
                      className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                      aria-label="Remove image"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed py-6 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    <ImagePlus className="h-5 w-5" />
                    <span>Click to upload an image</span>
                    <span className="text-[10px]">PNG, JPG, WEBP up to 5MB</span>
                  </button>
                )}
                {imagePreview ? (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={imageLayout !== "FULL" ? "default" : "outline"}
                      onClick={() => setValue("imageLayout", "CARD")}
                    >
                      Cropped card
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={imageLayout === "FULL" ? "default" : "outline"}
                      onClick={() => setValue("imageLayout", "FULL")}
                    >
                      Whole picture
                    </Button>
                  </div>
                ) : null}
                {imagePreview && imageLayout === "FULL" ? (
                  <p className="text-xs text-muted-foreground">
                    The whole image is shown, with the title and message above it.
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  When to send
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={sendMode === "now" ? "default" : "outline"}
                    onClick={() => {
                      setValue("sendMode", "now", { shouldValidate: true });
                      setValue("scheduledAt", "", { shouldValidate: true });
                    }}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    Send now
                  </Button>
                  <Button
                    type="button"
                    variant={sendMode === "schedule" ? "default" : "outline"}
                    onClick={() =>
                      setValue("sendMode", "schedule", { shouldValidate: true })
                    }
                  >
                    <Clock className="mr-2 h-4 w-4" />
                    Schedule
                  </Button>
                </div>
                {sendMode === "schedule" ? (
                  <div className="space-y-2 pt-1">
                    <Input
                      type="datetime-local"
                      min={datetimeLocalMin()}
                      aria-invalid={Boolean(errors.scheduledAt)}
                      {...register("scheduledAt")}
                    />
                    {errors.scheduledAt ? (
                      <p className="text-sm text-destructive">
                        {errors.scheduledAt.message}
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        Recipients will not see this until the scheduled time.
                      </p>
                    )}
                  </div>
                ) : null}
              </div>

              <Button type="submit" className="w-full" disabled={sending}>
                {sendMode === "schedule" ? "Review & Schedule" : "Review & Send"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* History Section */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <History className="h-4 w-4" /> Broadcast History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableTableHead
                    label="Audience"
                    sortKey="audience"
                    sortConfig={sortConfig}
                    onSort={handleSort}
                  />
                  <TableCell className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Image
                  </TableCell>
                  <SortableTableHead
                    label="Title"
                    sortKey="title"
                    sortConfig={sortConfig}
                    onSort={handleSort}
                  />
                  <SortableTableHead
                    label="Message"
                    sortKey="message"
                    sortConfig={sortConfig}
                    onSort={handleSort}
                  />
                  <SortableTableHead
                    label="Date"
                    sortKey="createdAt"
                    sortConfig={sortConfig}
                    onSort={handleSort}
                  />
                  <TableCell className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Status
                  </TableCell>
                  <TableCell className="text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-10 w-10 rounded" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-32" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-48" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-24" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-16" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="ml-auto h-8 w-8 rounded" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : sortedHistory.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-12 text-muted-foreground italic"
                    >
                      No broadcast history found.
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedHistory.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={AUDIENCE_BADGE[h.audience]}
                        >
                          {audienceLabel(h.audience)}
                          {h.audience === "SINGLE_USER" && h.targetUserId
                            ? ` #${h.targetUserId}`
                            : ""}
                          {h.audience === "SINGLE_SHOP" && h.targetShopId
                            ? ` #${h.targetShopId}`
                            : ""}
                          {h.audience === "MULTI_USER" && h.targetUserIds?.length
                            ? ` (${h.targetUserIds.length})`
                            : ""}
                          {h.audience === "MULTI_SHOP" && h.targetShopIds?.length
                            ? ` (${h.targetShopIds.length})`
                            : ""}
                          {h.audience === "AREA"
                            ? ` (${h.targetUserIds?.length ?? 0}${h.radiusKm ? ` · ${h.radiusKm} km` : ""})`
                            : ""}
                          {h.audience === "SHOP_RADIUS"
                            ? ` #${h.targetShopId ?? ""}${h.radiusKm ? ` · ${h.radiusKm} km` : ""} (${h.targetUserIds?.length ?? 0})`
                            : ""}
                          {h.imageLayout === "FULL" ? " · full image" : ""}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {h.imageUrl ? (
                          <img
                            src={h.imageUrl}
                            alt={h.title}
                            className="h-10 w-10 rounded object-cover"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="font-medium text-sm">
                        {h.title}
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <p className="text-xs truncate" title={h.message || undefined}>
                          {h.message?.trim() ? h.message : "—"}
                        </p>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {h.scheduledAt && !h.sentAt
                          ? new Date(h.scheduledAt).toLocaleString()
                          : h.sentAt
                            ? new Date(h.sentAt).toLocaleString()
                            : h.createdAt
                              ? new Date(h.createdAt).toLocaleString()
                              : "—"}
                      </TableCell>
                      <TableCell>
                        {h.scheduledAt && !h.sentAt ? (
                          <Badge
                            variant="outline"
                            className="text-amber-600 bg-amber-50 border-amber-100"
                          >
                            Scheduled
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-emerald-600 bg-emerald-50 border-emerald-100"
                          >
                            Sent
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive"
                          aria-label="Delete broadcast"
                          onClick={() =>
                            setDeleteDialog({
                              open: true,
                              id: h.id,
                              title: h.title,
                            })
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
          <DataTablePagination
            currentPage={page + 1}
            totalPages={totalPages}
            totalItems={totalElements}
            pageSize={pageSize}
            onPageChange={(p) => setPage(p - 1)}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(0);
            }}
          />
        </Card>
      </div>

      <BroadcastConfirmDialog
        open={pendingBroadcast != null}
        onOpenChange={(open) => {
          if (!open && !sending) setPendingBroadcast(null);
        }}
        audience={pendingBroadcast?.audience ?? "ALL"}
        audienceLabel={
          pendingBroadcast ? audienceLabel(pendingBroadcast.audience) : ""
        }
        audienceDetail={pendingAudienceDetail}
        title={pendingBroadcast?.title ?? ""}
        message={pendingBroadcast?.message ?? ""}
        whenLabel={pendingWhenLabel}
        confirmText={
          pendingBroadcast?.sendMode === "schedule"
            ? "Confirm schedule"
            : "Confirm send"
        }
        loading={sending}
        onConfirm={handleConfirmSend}
      />

      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog((prev) => ({ ...prev, open }))}
        title="Delete Broadcast"
        description={`Are you sure you want to delete "${deleteDialog.title}"? This removes it from the history and cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleting}
      />
    </div>
  );
}
