import { apiClient } from './apiClient';

export interface ShopBankInfo {
  methodName: string;
  accountName: string | null;
  accountNumber: string | null;
  qrUrl: string | null;
}

export interface ShopDailyPayoutRow {
  shopId: number;
  shopName: string;
  shopNameMm: string | null;
  shopPhone: string | null;
  telegramLinked: boolean;
  telegramUsername: string | null;
  bankInfo: ShopBankInfo | null;
  orderCount: number;
  deliveredOrderCount: number;
  grossFoodSales: number;
  shopDiscount: number;
  freeDeliverySubsidy: number;
  taxAmount: number;
  priorityTipFee: number;
  waitTimeFee: number;
  codCashAmount: number;
  baseNetPayoutThb: number;
  unpaidPenaltyCount: number;
  unpaidPenaltyThb: number;
  isLalamoveDispatchLocked: boolean;
  payoutStatus: 'PENDING' | 'PAID';
  penaltiesDeducted: number;
  finalPaidAmountThb: number | null;
  transferRef: string | null;
  note: string | null;
  paidAt: string | null;
  paidByAdminId: number | null;
  telegramSentAt: string | null;
}

export interface DailyUnitEconomics {
  date: string;
  verifiedCompletedOrders: number;
  gmvTotalThb: number;
  serviceFeeIncomeThb: number;
  platformTipIncomeThb: number;
  customerDeliveryFeeThb: number;
  shopFreeDeliverySubsidyThb: number;
  lalamoveDeliveryCostEstThb: number;
  bankSatangDiscountThb: number;
  netPlatformMarginThb: number;
}

export interface DailyPayoutBoardResponse {
  date: string;
  summary: {
    totalShopsWithSales: number;
    paidShopsCount: number;
    pendingShopsCount: number;
    totalBasePayoutDueThb: number;
    totalPaidOutThb: number;
    totalPendingPayoutThb: number;
    totalUnpaidPenaltiesThb: number;
  };
  unitEconomics: DailyUnitEconomics;
  shops: ShopDailyPayoutRow[];
}

export interface MarkShopPayoutPaidPayload {
  shopId: number;
  date?: string;
  transferRef?: string;
  note?: string;
  deductUnpaidPenalties?: boolean;
  sendTelegramReceipt?: boolean;
}

export interface MarkShopPayoutPaidResult {
  ok: boolean;
  shopId: number;
  date: string;
  netPayoutThb: number;
  penaltiesDeducted: number;
  penaltiesResolvedCount: number;
  telegramSent: boolean;
  telegramError?: string;
}

export interface VerifiedShopHealthItem {
  shopId: number;
  shopName: string;
  shopNameMm: string | null;
  phone: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  gpsValid: boolean;
  thaiPhoneValid: boolean;
  hasPayoutBank: boolean;
  payoutBankLabel: string | null;
  telegramLinked: boolean;
  telegramUsername: string | null;
  isOpen: boolean;
  isActive: boolean;
  adminDisabled: boolean;
  deliveryEnabled: boolean;
  isKitchenPaused: boolean;
  pauseReason: string | null;
  pausedUntil: string | null;
  busyModeEnabled: boolean;
  unpaidStrikesCount: number;
  unpaidFineTotalThb: number;
  maxUnpaidPenaltyStrikes: number;
  isLalamoveDispatchLocked: boolean;
  issues: string[];
  healthStatus: 'READY' | 'WARNING' | 'CRITICAL';
}

export interface VerifiedShopsHealthResponse {
  summary: {
    totalVerified: number;
    readyCount: number;
    warningCount: number;
    criticalCount: number;
    autoPausedOrClosedCount: number;
    lalamoveLockedCount: number;
    missingGpsCount: number;
    missingPhoneCount: number;
    missingBankCount: number;
    missingTelegramCount: number;
  };
  shops: VerifiedShopHealthItem[];
}

export interface LiveAttentionSummary {
  shopNoResponseOver5m: number;
  cookingNoRiderOver30m: number;
  searchingRiderOver5m: number;
  onTheWayOver50m: number;
  unmatchedOrRefundCount: number;
  totalAttentionCount: number;
  checkedAt: string;
}

export const adminOpsService = {
  async getDailyPayoutBoard(
    date?: string,
    includeZero = false,
  ): Promise<DailyPayoutBoardResponse> {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (includeZero) params.set('includeZero', 'true');
    const qs = params.toString();
    return apiClient.get<DailyPayoutBoardResponse>(
      `/api/admin/shop-payouts${qs ? `?${qs}` : ''}`,
    );
  },

  async markShopPayoutPaid(
    payload: MarkShopPayoutPaidPayload,
  ): Promise<MarkShopPayoutPaidResult> {
    return apiClient.post<MarkShopPayoutPaidResult>(
      '/api/admin/shop-payouts/mark-paid',
      payload,
    );
  },

  async revertShopPayoutPaid(payload: {
    shopId: number;
    date?: string;
    reason?: string;
  }): Promise<{
    ok: boolean;
    shopId: number;
    date: string;
    status: 'PENDING';
    note: string;
  }> {
    return apiClient.post(
      '/api/admin/shop-payouts/revert-paid',
      payload,
    );
  },

  async getVerifiedShopsHealth(): Promise<VerifiedShopsHealthResponse> {
    return apiClient.get<VerifiedShopsHealthResponse>(
      '/api/admin/shop-payouts/verified-health',
    );
  },

  async reopenVerifiedShop(
    shopId: number,
  ): Promise<{ ok: boolean; shopId: number; shopName: string }> {
    return apiClient.post<{ ok: boolean; shopId: number; shopName: string }>(
      `/api/admin/shop-payouts/shops/${shopId}/reopen`,
      {},
    );
  },

  async getLiveAttentionSummary(): Promise<LiveAttentionSummary> {
    return apiClient.get<LiveAttentionSummary>(
      '/api/admin/shop-payouts/attention-summary',
    );
  },
};
