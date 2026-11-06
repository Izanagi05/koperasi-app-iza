/**
 * Direktori akun sampel untuk layar pengelolaan pengguna yang saat ini belum
 * memiliki kontrak endpoint backend. Modul ini TIDAK dipakai untuk login,
 * pemulihan sesi, atau validasi token.
 */
import type { Pengguna, PenggunaRole } from "../types";
import { INITIAL_USERS } from "../data/mockData";

export interface ManagedAccountRecord {
  username: string;
  email: string;
  user: Pengguna;
  isActive: boolean;
}

interface StoredAccountRecord extends ManagedAccountRecord {
  /** Field lama boleh ada di localStorage, tetapi tidak digunakan untuk login. */
  password?: string;
}

const STORAGE_ACCOUNTS = "ksp.accounts.v1";

const DEMO_USERNAMES: Record<PenggunaRole, string> = {
  ketua: "ketua",
  bendahara: "bendahara",
  sekretaris: "sekretaris",
  pengawas: "pengawas",
  anggota: "budi_santoso",
  calon_anggota: "calon_dimas",
};

function readStoredAccounts(): StoredAccountRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_ACCOUNTS);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const validRecords = parsed.filter(isStoredAccountRecord);
    // Data demo lama menyimpan password plaintext. Hilangkan field tersebut
    // dari storage; direktori pengguna hanya memerlukan identitas dan status.
    const sanitized = validRecords.map(({ username, email, user, isActive }) => ({
      username,
      email,
      user,
      isActive,
    }));
    if (JSON.stringify(validRecords) !== JSON.stringify(sanitized)) {
      try {
        window.localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(sanitized));
      } catch {
        // Data yang sudah dibaca tetap dapat ditampilkan meskipun storage read-only.
      }
    }
    return sanitized;
  } catch {
    return [];
  }
}

function isStoredAccountRecord(value: unknown): value is StoredAccountRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const pengguna = record.user;

  return (
    typeof record.username === "string" &&
    typeof record.email === "string" &&
    typeof record.isActive === "boolean" &&
    typeof pengguna === "object" &&
    pengguna !== null &&
    typeof (pengguna as Record<string, unknown>).id === "string" &&
    typeof (pengguna as Record<string, unknown>).name === "string" &&
    typeof (pengguna as Record<string, unknown>).role === "string"
  );
}

export function allManagedAccounts(): ManagedAccountRecord[] {
  const demoRecords = (Object.keys(INITIAL_USERS) as PenggunaRole[]).map((role) => ({
    username: DEMO_USERNAMES[role],
    email: INITIAL_USERS[role].email,
    user: INITIAL_USERS[role],
    isActive: true,
  }));

  return [...demoRecords, ...readStoredAccounts().map(({ username, email, user, isActive }) => ({
    username,
    email,
    user,
    isActive,
  }))];
}

export function setAccountActive(penggunaId: string, isActive: boolean): void {
  const accounts = readStoredAccounts();
  const index = accounts.findIndex((account) => account.user.id === penggunaId);
  if (index < 0) return;

  accounts[index] = { ...accounts[index], isActive };
  try {
    window.localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(accounts));
  } catch {
    // Direktori sampel tidak boleh membuat halaman crash saat storage gagal.
  }
}
