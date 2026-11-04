import type { SessionUser } from "@/types/auth";

// Tidak lagi dipakai sebagai sesi default (sesi kini berasal dari login).
// Dipertahankan hanya sebagai contoh bentuk SessionUser.
export const DEV_USER: SessionUser = {
  id: "dev-1",
  name: "User Dev",
  role: "ketua",
};
