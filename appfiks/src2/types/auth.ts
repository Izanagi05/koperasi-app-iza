export type Role =
  | "ketua"
  | "sekretaris"
  | "bendahara"
  | "pengawas"
  | "anggota"
  | "calon_anggota";

export type MemberStatus = "calon" | "anggota";

export type SessionUser = {
  id: string;
  name: string;
  role: Role;
  email?: string;
  memberId?: string;
  avatarUrl?: string;
  memberNumber?: string;
};
