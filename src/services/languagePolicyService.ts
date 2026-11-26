import { apiClient } from './apiClient';
import { config } from '../config/config';

export interface LanguagePolicy {
  customer: boolean;
  shop: boolean;
  website: boolean;
  welcomeImage?: string | null;
  updatedAt?: string;
}

export type LanguageTarget = 'customer' | 'shop' | 'website';

export const languagePolicyService = {
  get: (): Promise<LanguagePolicy> => {
    return apiClient.get<LanguagePolicy>(config.endpoints.admin.system.languagePolicy);
  },

  update: (payload: Partial<Record<LanguageTarget, boolean>>): Promise<LanguagePolicy> => {
    return apiClient.put<LanguagePolicy>(config.endpoints.admin.system.languagePolicy, payload);
  },

  uploadWelcomeImage: (file: File): Promise<LanguagePolicy> => {
    const body = new FormData();
    body.append('image', file);
    return apiClient.post<LanguagePolicy>(
      `${config.endpoints.admin.system.languagePolicy}/welcome-image`,
      body,
    );
  },

  removeWelcomeImage: (): Promise<LanguagePolicy> => {
    return apiClient.delete<LanguagePolicy>(
      `${config.endpoints.admin.system.languagePolicy}/welcome-image`,
    );
  },
};
