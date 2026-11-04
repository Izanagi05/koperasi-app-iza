import { useEffect, useState, type ReactNode } from "react";
import { useAppDispatch } from "../../store/hooks";
import {
  clearApiAccessToken,
  getApiAccessToken,
} from "../../services/api/client";
import { authActions, mapApiUserToAppUser, resolveApiUserRole } from "../../store/slices/authSlice";
import { authService } from "../../services/api/authService";

export default function AuthBootstrap({
  children,
}: {
  children: ReactNode;
}) {
  const dispatch = useAppDispatch();
  const [ready, setReady] = useState(() => !getApiAccessToken());

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const token = getApiAccessToken();

        if (!token) {
          dispatch(authActions.clearSession());
          return;
        }

        const result = await authService.me();
        const role = resolveApiUserRole(result.user);

        if (!role) {
          throw new Error("Role akun tidak dikenali.");
        }

        if (active) {
          dispatch(
            authActions.setCurrentUser({
              user: mapApiUserToAppUser(result.user, role),
              role,
            }),
          );
        }
      } catch {
        if (active) {
          clearApiAccessToken();
          dispatch(authActions.clearSession());
        }
      } finally {
        if (active) setReady(true);
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, [dispatch]);

  if (!ready) {
    return <div className="p-6">Memeriksa sesi...</div>;
  }

  return children;
}
