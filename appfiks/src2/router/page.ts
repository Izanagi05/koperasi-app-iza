import type { ComponentType } from "react";

// Membungkus import() agar tiap halaman jadi chunk terpisah (lazy loading).
export const page = (loader: () => Promise<{ default: ComponentType }>) => ({
  lazy: async () => ({ Component: (await loader()).default }),
});
