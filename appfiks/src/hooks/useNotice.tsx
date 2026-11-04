import { useCallback, useEffect, useState, type ReactNode } from "react";

/** Banner notifikasi sederhana. Pakai: const [notice, notify] = useNotice(); lalu render {notice}. */
export function useNotice(): [ReactNode, (message: string, type?: "success" | "error") => void] {
  const [state, setState] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    if (!state) return;
    const t = window.setTimeout(() => setState(null), 5000);
    return () => window.clearTimeout(t);
  }, [state]);

  const notify = useCallback((message: string, type: "success" | "error" = "success") => setState({ message, type }), []);

  const node = state ? (
    <div
      role="status"
      className={`p-3 rounded-xl border text-xs font-medium print:hidden ${
        state.type === "success"
          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
          : "bg-red-50 border-red-200 text-red-800"
      }`}
    >
      {state.message}
    </div>
  ) : null;

  return [node, notify];
}
