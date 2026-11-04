import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store";
import type { SessionUser } from "@/types/auth";
import type { User } from "@/types";
import { authActions } from "@/store/slices/authSlice";
import {
  authenticate,
  loadSession,
  saveSession,
  toSession,
} from "@/services/authService";

type LoginResult = { ok: true; user: SessionUser } | { ok: false; message: string };

type AuthState = {
  user: SessionUser | null;
  /** Masuk dengan username/email + password. */
  login: (identifier: string, password: string) => LoginResult;
  /** Masuk langsung dengan objek User (akun demo 1-klik / setelah pendaftaran). */
  loginAs: (user: User) => SessionUser;
  logout: () => void;
  /** Dipertahankan agar kode lama yang memanggil setUser tetap jalan. */
  setUser: (user: SessionUser | null) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useDispatch();

  // Sesi dipulihkan dari localStorage; Redux (currentUser/currentRole) diselaraskan
  // supaya halaman yang memakai useApp() melihat pengguna yang sama dengan layout.
  const [sessionUser, setSessionUser] = useState<User | null>(() => {
    const stored = loadSession();
    if (stored) dispatch(authActions.setCurrentUser({ user: stored, role: stored.role }));
    return stored;
  });

  // Calon anggota yang sudah diaktifkan (Simpanan Pokok dibayar & berkas terverifikasi)
  // otomatis naik peran menjadi anggota tanpa harus login ulang.
  const myMemberStatus = useSelector((state: RootState) =>
    sessionUser?.memberId
      ? state.cooperative.members.find((m) => m.id === sessionUser.memberId)?.status
      : undefined,
  );
  useEffect(() => {
    if (sessionUser?.role === "calon_anggota" && myMemberStatus === "ACTIVE") {
      const upgraded: User = { ...sessionUser, role: "anggota" };
      saveSession(upgraded);
      setSessionUser(upgraded);
      dispatch(authActions.setCurrentUser({ user: upgraded, role: "anggota" }));
    }
  }, [sessionUser, myMemberStatus, dispatch]);

  const loginAs = useCallback(
    (user: User) => {
      saveSession(user);
      setSessionUser(user);
      dispatch(authActions.setCurrentUser({ user, role: user.role }));
      return toSession(user);
    },
    [dispatch],
  );

  const login = useCallback<AuthState["login"]>(
    (identifier, password) => {
      const result = authenticate(identifier, password);
      if (!result.ok) return result;
      return { ok: true, user: loginAs(result.user) };
    },
    [loginAs],
  );

  const logout = useCallback(() => {
    saveSession(null);
    setSessionUser(null);
    dispatch(authActions.signOutToMemberPreview());
  }, [dispatch]);

  const setUser = useCallback(
    (u: SessionUser | null) => {
      if (!u) return logout();
      loginAs({ ...u, email: u.email ?? "", phone: "" } as User);
    },
    [loginAs, logout],
  );

  const value = useMemo<AuthState>(
    () => ({
      user: sessionUser ? toSession(sessionUser) : null,
      login,
      loginAs,
      logout,
      setUser,
    }),
    [sessionUser, login, loginAs, logout, setUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return ctx;
}
