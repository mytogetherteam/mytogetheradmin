import { apiClient } from "./apiClient";
import { config } from "@/config/config";

export interface PlatformFeeTipConfigDTO {
  serviceFeeEnabled: boolean;
  serviceFeePromoFree: boolean;
  serviceFeeTier1Max: number;
  serviceFeeTier1Fee: number;
  serviceFeeTier2Max: number;
  serviceFeeTier2Fee: number;
  serviceFeeTier3Fee: number;
  tipsEnabled: boolean;
  tipsPresets: number[];
  tipsPopularAmount: number;
  tipsAllowCustom: boolean;
  tipsMaxAmount: number;
  tipsTitleEn: string;
  tipsTitleMm: string;
  tipsTitleTh: string;
  tipsSubtitleEn: string;
  tipsSubtitleMm: string;
  tipsSubtitleTh: string;
  tipsThankYouEn: string;
  tipsThankYouMm: string;
  tipsThankYouTh: string;
  updatedAt?: string;
}

export interface PlatformFeeTipStatBucketDTO {
  serviceFeeTotal: number;
  platformTipTotal: number;
  tippedOrders: number;
  verifiedOrders: number;
}

export interface PlatformFeeTipStatsDTO {
  today: PlatformFeeTipStatBucketDTO;
  last30Days: PlatformFeeTipStatBucketDTO;
  allTime: PlatformFeeTipStatBucketDTO;
}

class PlatformFeeTipService {
  async get(): Promise<PlatformFeeTipConfigDTO> {
    return apiClient.get<PlatformFeeTipConfigDTO>(
      config.endpoints.admin.system.platformFeesTips,
    );
  }

  async update(
    payload: Partial<PlatformFeeTipConfigDTO>,
  ): Promise<PlatformFeeTipConfigDTO> {
    return apiClient.put<PlatformFeeTipConfigDTO>(
      config.endpoints.admin.system.platformFeesTips,
      payload,
    );
  }

  async getStats(): Promise<PlatformFeeTipStatsDTO> {
    return apiClient.get<PlatformFeeTipStatsDTO>(
      `${config.endpoints.admin.system.platformFeesTips}/stats`,
    );
  }
}

export const platformFeeTipService = new PlatformFeeTipService();
