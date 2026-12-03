import { config } from "@/config/config";
import { handleApiCall } from "@/lib/handleApiCall";
import { api } from "@/utils/axios";

export interface NewsPhotoDTO {
  id: number;
  newsId: number;
  url: string;
  position: number;
}

export interface NewsDTO {
  id: number;
  title: string;
  description: string;
  isActive: boolean;
  createdByAdminId: number;
  createdByAdmin?: {
    id: number;
    name?: string | null;
    username?: string | null;
    profileUrl?: string | null;
  };
  photos: NewsPhotoDTO[];
  likeCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface GenerateNewsAiPayload {
  prompt: string;
  category?: 'BANGKOK_LIFE' | 'IMMIGRATION_VISA' | 'WEATHER_TRAFFIC' | 'GENERAL';
}

export interface GenerateNewsAiResponse {
  title: string;
  description: string;
  category: 'BANGKOK_LIFE' | 'IMMIGRATION_VISA' | 'WEATHER_TRAFFIC' | 'GENERAL';
  suggestedPhoto?: string;
  warning?: string;
}

export interface PaginatedNews {
  content: NewsDTO[];
  totalElements: number;
  totalPages: number;
}

export const NewsService = {
  /** List all news articles (paginated). */
  getNews: async (params?: {
    page?: number;
    size?: number;
    search?: string;
  }): Promise<PaginatedNews> => {
    let url = config.endpoints.admin.news.base;
    const queryParams = new URLSearchParams();
    if (params?.page !== undefined)
      queryParams.append("page", params.page.toString());
    if (params?.size !== undefined)
      queryParams.append("size", params.size.toString());
    if (params?.search?.trim())
      queryParams.append("search", params.search.trim());
    const queryString = queryParams.toString();
    if (queryString) url += `?${queryString}`;

    const response = await handleApiCall<PaginatedNews>(() => api.get(url));
    if (response && Array.isArray(response.content)) return response;
    return { content: [], totalElements: 0, totalPages: 0 };
  },

  /** Get a single news article by id. */
  getNewsById: async (id: number): Promise<NewsDTO> => {
    return handleApiCall(() => api.get(config.endpoints.admin.news.detail(id)));
  },

  /** Create a news article (multipart: text fields + `photos` files). */
  createNews: async (data: FormData): Promise<NewsDTO> => {
    return handleApiCall(() => api.post(config.endpoints.admin.news.base, data));
  },

  /** Update a news article (multipart: text fields, `photos` files, `removePhotoIds`). */
  updateNews: async (id: number, data: FormData): Promise<NewsDTO> => {
    return handleApiCall(() =>
      api.patch(config.endpoints.admin.news.detail(id), data),
    );
  },

  /** Delete a news article. */
  deleteNews: async (id: number): Promise<void> => {
    return handleApiCall(() =>
      api.delete(config.endpoints.admin.news.detail(id)),
    );
  },

  /** Trigger Gemini AI to auto-fetch & post Bangkok news on demand. */
  autoPostBangkokNews: async (count: number = 1): Promise<NewsDTO[]> => {
    return handleApiCall(() =>
      api.post(`${config.endpoints.admin.news.base}/auto-post-bangkok?count=${count}`, {}),
    );
  },

  /** Generate an AI news draft from prompt/topic using Gemini. */
  generateNewsAi: async (payload: GenerateNewsAiPayload): Promise<GenerateNewsAiResponse> => {
    return handleApiCall(() =>
      api.post(`${config.endpoints.admin.news.base}/generate-ai`, payload),
    );
  },
};
