import { apiClient } from "./apiClient";
import { config } from "../config/config";

export type StampRewardType = "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_DELIVERY";

export interface StampProgram {
  isActive: boolean;
  stampLimit: number;
  rewardType: StampRewardType;
  rewardValue: number;
  customShops?: ShopStampProgram[];
}

export interface ShopStampProgram {
  shopId: number;
  exists?: boolean;
  isActive: boolean;
  stampLimit: number;
  rewardType: StampRewardType;
  rewardValue: number;
  shop: { nameEn: string; nameMm?: string | null; nameTh?: string | null };
}

export const stampService = {
  get: (): Promise<StampProgram> => apiClient.get<StampProgram>(config.endpoints.admin.stamps),
  update: (payload: Partial<StampProgram>): Promise<StampProgram> =>
    apiClient.put<StampProgram>(config.endpoints.admin.stamps, payload),
  getShop: (shopId: number): Promise<ShopStampProgram> =>
    apiClient.get<ShopStampProgram>(`${config.endpoints.admin.stamps}/shops/${shopId}`),
  updateShop: (shopId: number, payload: Partial<ShopStampProgram>): Promise<ShopStampProgram> =>
    apiClient.put<ShopStampProgram>(`${config.endpoints.admin.stamps}/shops/${shopId}`, payload),
};
