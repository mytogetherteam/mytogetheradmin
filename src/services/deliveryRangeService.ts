import { apiClient } from "./apiClient";
import { config } from "@/config/config";

export interface DeliveryRangeDTO {
  enabled: boolean;
  maxDeliveryKm: number;
  farWarningKm: number;
  feeBufferThb?: number;
  effectiveFeeBufferThb?: number;
  lalamoveEnv?: 'SANDBOX' | 'PRODUCTION';
  updatedAt?: string | null;
}

export interface UpdateDeliveryRangePayload {
  enabled: boolean;
  maxDeliveryKm: number;
  farWarningKm: number;
  feeBufferThb?: number;
}

export interface DeliveryPolicyConfigDTO {
  riderWaitWarnMinutes: number;
  riderWaitFineMinutes: number;
  riderWaitFineThb: number;
  maxUnpaidPenaltyStrikes: number;
  autoRedispatchOnEnRouteCancel: boolean;
  requireHandoverChecklist: boolean;
  defaultPrepTimeMinutes: number;
  busyModeExtraMinutes: number;
  policyTitleMm: string;
  policyTitleEn: string;
  policyNotesMm: string;
  policyNotesEn: string;
  updatedAt?: string;
}

export type ShopPenaltyStatus = 'UNPAID' | 'PAID' | 'WAIVED';

export interface ShopDeliveryPenaltyDTO {
  id: number;
  shopId: number;
  shopName: string;
  orderId: number;
  orderRef: string;
  lalamoveOrderId: string | null;
  driverName: string | null;
  waitingMinutes: number;
  fineAmountThb: number;
  status: ShopPenaltyStatus;
  reason: string;
  adminNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface DeliveryPolicyBundleDTO {
  policy: DeliveryPolicyConfigDTO;
  penalties: ShopDeliveryPenaltyDTO[];
}

export interface RainModeConfigDTO {
  enabled: boolean;
  rainSurgeThb: number;
  rainMaxDeliveryKm: number;
  extraEtaMinutes: number;
  autoWeatherCheckEnabled: boolean;
  weatherLat: number;
  weatherLon: number;
  rainAlertThresholdMm: number;
  stuckOrderAlertCount: number;
  noticeEn: string;
  noticeMm: string;
  noticeTh: string;
  updatedAt?: string;
}

export interface LiveWeatherSnapshotDTO {
  precipitationMm: number;
  rainMm: number;
  weatherCode: number;
  isRaining: boolean;
  label: string;
  checkedAt: string | null;
}

export interface StuckOrderSnapshotDTO {
  orderId: number;
  orderRef: string;
  shopId: number | null;
  shopName: string;
  shopPhone: string | null;
  itemPrice: number;
  lalamoveOrderId: string | null;
  waitMinutes: number;
}

export interface RainModeAdminStatusDTO {
  config: RainModeConfigDTO;
  weather: LiveWeatherSnapshotDTO;
  stuckOrders: StuckOrderSnapshotDTO[];
  stuckOver4mCount: number;
}

class DeliveryRangeService {
  async get(): Promise<DeliveryRangeDTO> {
    return apiClient.get<DeliveryRangeDTO>(config.endpoints.admin.system.deliveryRange);
  }

  async update(payload: UpdateDeliveryRangePayload): Promise<DeliveryRangeDTO> {
    return apiClient.put<DeliveryRangeDTO>(config.endpoints.admin.system.deliveryRange, payload);
  }

  async getPolicy(): Promise<DeliveryPolicyBundleDTO> {
    return apiClient.get<DeliveryPolicyBundleDTO>(`${config.endpoints.admin.system.deliveryRange}/policy`);
  }

  async updatePolicy(payload: Partial<DeliveryPolicyConfigDTO>): Promise<DeliveryPolicyConfigDTO> {
    return apiClient.put<DeliveryPolicyConfigDTO>(`${config.endpoints.admin.system.deliveryRange}/policy`, payload);
  }

  async resolvePenalty(
    penaltyId: number,
    payload: { status: ShopPenaltyStatus; adminNote?: string },
  ): Promise<ShopDeliveryPenaltyDTO> {
    return apiClient.put<ShopDeliveryPenaltyDTO>(
      `${config.endpoints.admin.system.deliveryRange}/penalties/${penaltyId}/resolve`,
      payload,
    );
  }

  async getRainMode(): Promise<RainModeAdminStatusDTO> {
    return apiClient.get<RainModeAdminStatusDTO>(`${config.endpoints.admin.system.deliveryRange}/rain-mode`);
  }

  async updateRainMode(payload: Partial<RainModeConfigDTO>): Promise<RainModeConfigDTO> {
    return apiClient.put<RainModeConfigDTO>(`${config.endpoints.admin.system.deliveryRange}/rain-mode`, payload);
  }

  async checkRainNow(): Promise<RainModeAdminStatusDTO> {
    return apiClient.post<RainModeAdminStatusDTO>(
      `${config.endpoints.admin.system.deliveryRange}/rain-mode/check-now`,
      {},
    );
  }

  async getDemoMode(): Promise<{ enabled: boolean; updatedAt: string }> {
    return apiClient.get<{ enabled: boolean; updatedAt: string }>(
      `${config.endpoints.admin.system.deliveryRange}/demo-mode`,
    );
  }

  async updateDemoMode(
    enabled: boolean,
  ): Promise<{ enabled: boolean; updatedAt: string }> {
    return apiClient.put<{ enabled: boolean; updatedAt: string }>(
      `${config.endpoints.admin.system.deliveryRange}/demo-mode`,
      { enabled },
    );
  }
}

export const deliveryRangeService = new DeliveryRangeService();
