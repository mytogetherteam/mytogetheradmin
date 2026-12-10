import { config } from "@/config/config";
import { apiClient } from "./apiClient";

export interface AdminMyDay {
  id: number;
  shopId: number;
  shopName: string;
  imageUrl: string;
  createdAt: string;
  expiresAt: string;
}

export interface AdminMyDayPage {
  items: AdminMyDay[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateAdminMyDayResponse {
  items: AdminMyDay[];
  count: number;
}

class MyDaysService {
  list(page: number, size = 24, shopId?: number): Promise<AdminMyDayPage> {
    return apiClient.get<AdminMyDayPage>(config.endpoints.admin.mydays.list, {
      params: { page, size, shopId },
    });
  }

  create(
    shopId: number,
    photos: File[],
    durationHours = 24,
  ): Promise<CreateAdminMyDayResponse> {
    const formData = new FormData();
    formData.append("shopId", String(shopId));
    formData.append("durationHours", String(durationHours));
    for (const file of photos) {
      formData.append("photos", file);
    }
    return apiClient.post<CreateAdminMyDayResponse>(
      config.endpoints.admin.mydays.list,
      formData,
    );
  }

  remove(id: number): Promise<null> {
    return apiClient.delete<null>(config.endpoints.admin.mydays.detail(id));
  }
}

export const myDaysService = new MyDaysService();
