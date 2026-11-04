/**
 * Layanan autentikasi sisi-klien (tanpa backend).
 * - Akun demo berasal dari INITIAL_USERS (data/mockData.ts).
 * - Akun hasil pendaftaran disimpan di localStorage.
 * Saat backend siap, ganti isi authenticate()/registerAccount() dengan authApi.login()/register.
 * PERINGATAN: password disimpan polos di localStorage hanya untuk demo.
 */
import type { User, UserRole } from "../types";
import type { SessionUser } from "../types/auth";
import { INITIAL_USERS } from "../data/mockData";

export interface Credential {
  username: string;
  email: string;
  password: string;
  user: User;
  isActive: boolean;
}

const STORAGE_ACCOUNTS = "ksp.accounts.v1";
const STORAGE_SESSION = "ksp.session.v1";
export const DEMO_PASSWORD = "password123";

const DEMO_USERNAMES: Record<UserRole, string> = {
  ketua: "ketua",
  bendahara: "bendahara",
  sekretaris: "sekretaris",
  pengawas: "pengawas",
  anggota: "budi_santoso",
  calon_anggota: "calon_dimas",
};

export const demoCredentials = (): Credential[] =>
  (Object.keys(INITIAL_USERS) as UserRole[]).map((role) => ({
    username: DEMO_USERNAMES[role],
    email: INITIAL_USERS[role].email,
    password: DEMO_PASSWORD,
    user: INITIAL_USERS[role],
    isActive: true,
  }));

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const registered = (): Credential[] => readJson<Credential[]>(STORAGE_ACCOUNTS, []);

export const allCredentials = (): Credential[] => [...demoCredentials(), ...registered()];

export const toSession = (user: User): SessionUser => ({
  id: user.id,
  name: user.name,
  role: user.role,
  email: user.email,
  memberId: user.memberId,
  avatarUrl: user.avatarUrl,
});

export function authenticate(
  identifier: string,
  password: string,
): { ok: true; user: User } | { ok: false; message: string } {
  const id = identifier.trim().toLowerCase();
  const found = allCredentials().find(
    (c) => c.username.toLowerCase() === id || c.email.toLowerCase() === id,
  );
  if (!found || found.password !== password) {
    return { ok: false, message: "Username/email atau password salah." };
  }
  if (!found.isActive) return { ok: false, message: "Akun dinonaktifkan. Hubungi sekretariat." };
  return { ok: true, user: found.user };
}

export function demoUser(role: UserRole): User {
  return INITIAL_USERS[role];
}

export function registerAccount(input: {
  username: string;
  email: string;
  password: string;
  fullName: string;
  phone: string;
  memberId: string;
}): { ok: true; user: User } | { ok: false; message: string } {
  const all = allCredentials();
  if (all.some((c) => c.username.toLowerCase() === input.username.trim().toLowerCase()))
    return { ok: false, message: "Username sudah dipakai." };
  if (all.some((c) => c.email.toLowerCase() === input.email.trim().toLowerCase()))
    return { ok: false, message: "Email sudah terdaftar." };
  const user: User = {
    id: `USR-CALON-${Date.now().toString(36).toUpperCase()}`,
    name: input.fullName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    role: "calon_anggota",
    memberId: input.memberId,
  };
  const next: Credential = {
    username: input.username.trim(),
    email: input.email.trim(),
    password: input.password,
    user,
    isActive: true,
  };
  localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify([...registered(), next]));
  return { ok: true, user };
}

export function resetPassword(email: string, newPassword: string): boolean {
  const list = registered();
  const idx = list.findIndex((c) => c.email.toLowerCase() === email.trim().toLowerCase());
  if (idx < 0) return false;
  list[idx] = { ...list[idx], password: newPassword };
  localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(list));
  return true;
}

export function emailExists(email: string): boolean {
  return allCredentials().some((c) => c.email.toLowerCase() === email.trim().toLowerCase());
}

export function setAccountActive(userId: string, isActive: boolean): void {
  const list = registered();
  const idx = list.findIndex((c) => c.user.id === userId);
  if (idx >= 0) {
    list[idx] = { ...list[idx], isActive };
    localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(list));
  }
}

export const saveSession = (user: User | null): void => {
  if (user) localStorage.setItem(STORAGE_SESSION, JSON.stringify(user));
  else localStorage.removeItem(STORAGE_SESSION);
};
export const loadSession = (): User | null => readJson<User | null>(STORAGE_SESSION, null);
