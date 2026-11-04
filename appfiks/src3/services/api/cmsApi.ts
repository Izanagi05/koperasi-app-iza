import type {
  CmsContentBlock,
  CmsMedia,
  CmsPage,
  SystemSetting,
} from "../../types/cooperative-modules";
import { apiRequest } from "./client";

export const cmsApi = {
  pages: () => apiRequest<CmsPage[]>("/cms/pages"),
  getPage: (slug: string) =>
    apiRequest<CmsPage & { blocks: CmsContentBlock[] }>(
      `/cms/pages/${encodeURIComponent(slug)}`,
    ),
  createPage: (data: Pick<CmsPage, "slug" | "title">) =>
    apiRequest<CmsPage>("/cms/pages", { method: "POST", body: data }),
  updatePage: (
    id: string,
    data: Partial<Pick<CmsPage, "slug" | "title" | "status">>,
  ) =>
    apiRequest<CmsPage>(`/cms/pages/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: data,
    }),
  publishPage: (id: string) =>
    apiRequest<CmsPage>(`/cms/pages/${encodeURIComponent(id)}/publish`, {
      method: "POST",
    }),
  saveBlock: (
    data: Omit<CmsContentBlock, "id" | "updatedAt"> & { id?: string },
  ) =>
    apiRequest<CmsContentBlock>(
      data.id ? `/cms/blocks/${encodeURIComponent(data.id)}` : "/cms/blocks",
      {
        method: data.id ? "PUT" : "POST",
        body: data,
      },
    ),
  uploadMedia: (data: FormData) =>
    apiRequest<CmsMedia>("/cms/media", { method: "POST", body: data }),
  media: () => apiRequest<CmsMedia[]>("/cms/media"),
  settings: () => apiRequest<SystemSetting[]>("/settings"),
  updateSetting: <T>(key: string, value: T) =>
    apiRequest<SystemSetting<T>>(`/settings/${encodeURIComponent(key)}`, {
      method: "PUT",
      body: { value },
    }),
};
