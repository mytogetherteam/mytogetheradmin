import { apiClient } from "./apiClient";
import { config } from "../config/config";

export type StampRewardType = "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_DELIVERY";

export interface StampProgram {
  isActive: boolean;
  stampLimit: number;
  rewardType: StampRewardType;
  rewardValue: number;
  customShops?: Array<{
    shopId: number;
    stampLimit: number;
    rewardType: StampRewardType;
    rewardValue: number;
    shop: { nameEn: string; nameMm?: string | null; nameTh?: string | null };
  }>;
}

export const stampService = {
  get: (): Promise<StampProgram> => apiClient.get<StampProgram>(config.endpoints.admin.stamps),
  update: (payload: Partial<StampProgram>): Promise<StampProgram> =>
    apiClient.put<StampProgram>(config.endpoints.admin.stamps, payload),
};
