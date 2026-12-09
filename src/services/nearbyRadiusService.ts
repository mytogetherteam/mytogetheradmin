import { apiClient } from "./apiClient";
import { config } from "@/config/config";

export interface NearbyRadiusDTO {
  radiusKm: number;
  updatedAt?: string | null;
}

class NearbyRadiusService {
  async get(): Promise<NearbyRadiusDTO> {
    return apiClient.get<NearbyRadiusDTO>(config.endpoints.admin.system.nearbyRadius);
  }

  async update(radiusKm: number): Promise<NearbyRadiusDTO> {
    return apiClient.put<NearbyRadiusDTO>(config.endpoints.admin.system.nearbyRadius, {
      radiusKm,
    });
  }
}

export const nearbyRadiusService = new NearbyRadiusService();
