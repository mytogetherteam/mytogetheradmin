import { config } from "@/config/config";
import { handleApiCall } from "@/lib/handleApiCall";
import { api } from "@/utils/axios";

export type BroadcastAudience =
  | "ALL"
  | "USERS"
  | "SHOP_ADMINS"
  | "OPERATION_ADMINS"
  | "SINGLE_USER"
  | "SINGLE_SHOP"
  | "USER_GROUP"
  | "SHOP_GROUP"
  | "MULTI_USER"
  | "MULTI_SHOP"
  | "AREA"
  | "SHOP_RADIUS";

export interface BroadcastHistoryItem {
  id: number;
  audience: BroadcastAudience;
  targetUserId: number | null;
  targetShopId: number | null;
  /** Set when audience is MULTI_USER. */
  targetUserIds?: number[];
  /** Set when audience is MULTI_SHOP. */
  targetShopIds?: number[];
  /** Set when audience is AREA. */
  targetDistrictIds?: number[];
  /** Kilometres from each district centre. Absent means the whole district. */
  radiusKm?: number | null;
  title: string;
  message: string;
  /** Optional image shown with the announcement. */
  imageUrl?: string | null;
  /** CARD is the cropped banner. FULL shows the whole picture. */
  imageLayout?: "CARD" | "FULL" | null;
  data?: Record<string, unknown> | null;
  /** ISO datetime. Present when the broadcast is scheduled for later. */
  scheduledAt?: string | null;
  /** ISO datetime. Present after the worker has delivered the push. */
  sentAt?: string | null;
  createdByAdminId: number;
  createdAt: string;
  updatedAt: string;
}

export interface SendBroadcastPayload {
  audience: BroadcastAudience;
  title: string;
  message: string;
  /** Required only when audience is SINGLE_USER. */
  targetUserId?: number;
  /** Required only when audience is SINGLE_SHOP. */
  targetShopId?: number;
  /** Required only when audience is MULTI_USER. */
  targetUserIds?: number[];
  /** Required only when audience is MULTI_SHOP. */
  targetShopIds?: number[];
  /** Required only when audience is AREA. */
  targetDistrictIds?: number[];
  /** Optional kilometres from each district centre, or from a shop pin. */
  radiusKm?: number;
  /** CARD crops the image. FULL shows the whole picture. */
  imageLayout?: "CARD" | "FULL";
  /** Optional image file to attach to the announcement. */
  image?: File | null;
  /** Optional structured payload (deep-link, image url, etc.). */
  data?: Record<string, unknown>;
  /** ISO datetime. Omit to send immediately. */
  scheduledAt?: string;
}

export interface SendBroadcastResult {
  status: string;
  broadcastId: number;
  scheduledAt?: string | null;
}

export interface PaginatedBroadcasts {
  content: BroadcastHistoryItem[];
  totalElements: number;
  totalPages: number;
}

/** Raw `{ items, totalCount, totalPages }` shape returned by the list endpoint. */
interface BroadcastListResponse {
  items: BroadcastHistoryItem[];
  totalCount: number;
  totalPages: number;
}

export const BroadcastService = {
  /** Queue a broadcast for delivery. Returns immediately. */
  send: async (payload: SendBroadcastPayload): Promise<SendBroadcastResult> => {
    const { image, targetUserId, targetShopId, targetUserIds, targetShopIds, targetDistrictIds, radiusKm, imageLayout, data, scheduledAt, ...rest } = payload;

    // Sent as multipart/form-data so an optional image can be attached; the
    // axios interceptor strips the JSON Content-Type when it sees a FormData body.
    const form = new FormData();
    form.append("audience", rest.audience);
    form.append("title", rest.title);
    form.append("message", rest.message);

    if (targetUserId != null) form.append("targetUserId", String(targetUserId));
    if (targetShopId != null) form.append("targetShopId", String(targetShopId));
    // Id arrays are JSON-encoded so a single-element list still parses as an
    // array server-side (see toNumberArray in create-broadcast.dto.ts).
    if (targetUserIds?.length) form.append("targetUserIds", JSON.stringify(targetUserIds));
    if (targetShopIds?.length) form.append("targetShopIds", JSON.stringify(targetShopIds));
    if (targetDistrictIds?.length) form.append("targetDistrictIds", JSON.stringify(targetDistrictIds));
    if (radiusKm != null) form.append("radiusKm", String(radiusKm));
    if (imageLayout) form.append("imageLayout", imageLayout);
    if (scheduledAt) form.append("scheduledAt", scheduledAt);
    if (data != null) form.append("data", JSON.stringify(data));
    if (image) form.append("image", image);

    return handleApiCall(() =>
      api.post(config.endpoints.admin.broadcasts.base, form),
    );
  },

  /** History of sent broadcasts (page is 0-based). */
  getHistory: async (
    page = 0,
    size = 10,
  ): Promise<PaginatedBroadcasts> => {
    const res = await handleApiCall<BroadcastListResponse>(() =>
      api.get(config.endpoints.admin.broadcasts.base, { params: { page, size } }),
    );
    return {
      content: res?.items ?? [],
      totalElements: res?.totalCount ?? 0,
      totalPages: res?.totalPages ?? 1,
    };
  },

  /** How many users have a GPS fix within range of one shop. */
  previewShopRadius: async (payload: {
    shopId: number;
    radiusKm?: number;
  }): Promise<{ count: number }> => {
    return handleApiCall(() =>
      api.post(`${config.endpoints.admin.broadcasts.base}/shop-radius-preview`, payload),
    );
  },

  /** How many users currently match an area. */
  previewArea: async (payload: {
    districtIds: number[];
    radiusKm?: number;
  }): Promise<{ count: number }> => {
    return handleApiCall(() =>
      api.post(`${config.endpoints.admin.broadcasts.base}/area-preview`, payload),
    );
  },

  /** Delete a sent broadcast from the history. */
  remove: async (id: number): Promise<void> => {
    await handleApiCall(() =>
      api.delete(config.endpoints.admin.broadcasts.detail(id)),
    );
  },
};
