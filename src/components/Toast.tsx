"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

type Toast = { id: number; message: string; kind: "success" | "error" | "info" };
const ToastCtx = createContext<(message: string, kind?: Toast["kind"]) => void>(() => {});

export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((message: string, kind: Toast["kind"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="toast-in flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-lg min-w-[260px]"
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                t.kind === "success" ? "bg-emerald-500" : t.kind === "error" ? "bg-rose-500" : "bg-[#4F46E5]"
              }`}
            />
            <p className="text-sm text-[#0F172A]">{t.message}</p>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
