import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
// import authService  from "../../services/authService";
import {
  getApiAccessToken,
  clearApiAccessToken,
} from "../../services/api/client";
import { authActions } from "../../store/slices/authSlice";
import { authService } from "../../services/api";

export default function AuthBootstrap({
  children,
}: {
  children: React.ReactNode;
}) {
  const dispatch = useDispatch();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        if (!getApiAccessToken()) return;

        const result = await authService.me();

        if (active) {
          dispatch(
            authActions.setCurrentUser({
              user: result.user,
              role: result.user.role,
            }),
          );
        }
      } catch {
        clearApiAccessToken();

        if (active) {
          dispatch(authActions.signOutToMemberPreview());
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