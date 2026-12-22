import { apiClient } from './apiClient';

export interface BankBridgeConfig {
  autoVerifyEnabled: boolean;
  activeStartHour: number;
  activeEndHour: number;
  geminiFallbackEnabled: boolean;
  geminiAutoApproveMaxAmount: number;
  updatedBy: number | null;
  updatedAt: string | null;
}

export interface BankBridgeDevice {
  deviceId: string;
  online: boolean;
  manualPaused: boolean;
  listenerConnected: boolean;
  notificationAccessGranted: boolean;
  batteryLevel: number;
  isCharging: boolean;
  networkType: string;
  pendingQueueCount: number;
  allowedPackages: string | null;
  deviceModel: string | null;
  appVersion: string | null;
  lastEventSentAt: string | null;
  lastSeenAt: string;
  ageSeconds: number;
}

export interface BankBridgeTodaySummary {
  date: string;
  bankNotiCount: number;
  easySlipCount: number;
  geminiCount: number;
  adminManualCount: number;
  bankActualReceived: number;
  orderTotalValue: number;
  totalSatangDiscount: number;
  unmatchedPendingCount: number;
  refundAlertPendingCount: number;
}

export interface BankBridgeDashboardStatus {
  config: BankBridgeConfig;
  health: {
    bridgeOnline: boolean;
    manualOverrideOff: boolean;
    manualPausedOnDevice: boolean;
    lastSeenAt: string | null;
    deviceId: string | null;
    batteryLevel: number | null;
    isCharging: boolean | null;
    networkType: string | null;
    listenerConnected: boolean;
  };
  withinOperatingHours: boolean;
  bangkokTime: string;
  telegramConfigured: boolean;
  devices: BankBridgeDevice[];
  todaySummary: BankBridgeTodaySummary;
}

export interface BankIncomingLogItem {
  id: number;
  eventId: string;
  deviceId: string;
  source: string;
  packageName: string;
  title: string;
  rawText: string;
  parsedAmount: number | null;
  parsedSatang: number | null;
  remainingBalance: number | null;
  accountTail: string | null;
  parserUsed: string | null;
  direction: string | null;
  matchedOrderId: number | null;
  status: string;
  errorMessage: string | null;
  resolvedAt: string | null;
  resolvedBy: number | null;
  resolvedNote: string | null;
  receivedAt: string;
  createdAt: string;
}

export interface BankIncomingLogsPage {
  items: BankIncomingLogItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface UnpaidCompanyOrder {
  id: number;
  orderRef: string;
  status: string;
  shopName: string;
  customerName: string;
  customerPhone: string | null;
  baseAmount: number;
  expectedAmount: number;
  satangDiscount: number;
  updatedAt: string;
}

export interface ReconciliationRow {
  orderId: number;
  orderRef: string;
  shopName: string;
  customerName: string;
  orderStatus: string;
  orderTotal: number;
  paidAmount: number;
  satangDiscount: number;
  verifiedBy: string;
  paidAt: string;
}

export interface ReconciliationReport {
  totals: {
    from: string;
    to: string;
    totalOrders: number;
    bankNotiCount: number;
    easySlipCount: number;
    geminiCount: number;
    adminManualCount: number;
    bankActualReceived: number;
    orderTotalValue: number;
    totalSatangDiscount: number;
  };
  rows: ReconciliationRow[];
}

export const bankBridgeService = {
  async getStatus(): Promise<BankBridgeDashboardStatus> {
    return apiClient.get<BankBridgeDashboardStatus>('/api/admin/bank-bridge/status');
  },

  async updateConfig(
    patch: Partial<Pick<
      BankBridgeConfig,
      | 'autoVerifyEnabled'
      | 'activeStartHour'
      | 'activeEndHour'
      | 'geminiFallbackEnabled'
      | 'geminiAutoApproveMaxAmount'
    >>,
  ): Promise<BankBridgeConfig> {
    return apiClient.patch<BankBridgeConfig>('/api/admin/bank-bridge/config', patch);
  },

  async getLogs(params: {
    status?: string;
    unresolvedOnly?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<BankIncomingLogsPage> {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'ALL') query.set('status', params.status);
    if (params.unresolvedOnly) query.set('unresolvedOnly', 'true');
    if (params.limit) query.set('limit', String(params.limit));
    if (params.offset) query.set('offset', String(params.offset));
    const qs = query.toString();
    return apiClient.get<BankIncomingLogsPage>(
      `/api/admin/bank-bridge/logs${qs ? `?${qs}` : ''}`,
    );
  },

  async matchLogToOrder(
    logId: number,
    orderId: number,
    note?: string,
  ): Promise<{ ok: boolean; orderId: number; orderStatus: string }> {
    return apiClient.post(`/api/admin/bank-bridge/logs/${logId}/match`, {
      orderId,
      note,
    });
  },

  async resolveLog(
    logId: number,
    note: string,
  ): Promise<{ ok: boolean; log: BankIncomingLogItem }> {
    return apiClient.patch(`/api/admin/bank-bridge/logs/${logId}/resolve`, { note });
  },

  async testTelegram(): Promise<{ ok: boolean; chatCount: number; message: string }> {
    return apiClient.post('/api/admin/bank-bridge/test-telegram', {});
  },

  async getUnpaidOrders(): Promise<UnpaidCompanyOrder[]> {
    return apiClient.get<UnpaidCompanyOrder[]>('/api/admin/bank-bridge/unpaid-orders');
  },

  async getReconciliation(from?: string, to?: string): Promise<ReconciliationReport> {
    const query = new URLSearchParams();
    if (from) query.set('from', from);
    if (to) query.set('to', to);
    const qs = query.toString();
    return apiClient.get<ReconciliationReport>(
      `/api/admin/bank-bridge/reconciliation${qs ? `?${qs}` : ''}`,
    );
  },

  async sendClosingReport(date?: string): Promise<{ ok: boolean; date: string }> {
    return apiClient.post('/api/admin/bank-bridge/send-closing-report', date ? { date } : {});
  },
};
