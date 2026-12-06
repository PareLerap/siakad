"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import Icon from "./Icon";
import { Button, Card } from "./Primitives";

const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((tone, message) => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, tone, message }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 4500);
  }, []);
  const api = useMemo(() => ({ success: (m) => push("success", m), error: (m) => push("error", m) }), [push]);
  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="no-print fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast-in flex items-start gap-2 rounded-lg border bg-white px-3.5 py-3 text-sm shadow-lg ${t.tone === "success" ? "border-emerald-200" : "border-red-200"}`}>
            <span className={t.tone === "success" ? "text-emerald-600" : "text-red-600"}>
              <Icon name={t.tone === "success" ? "check" : "alert"} className="mt-0.5 h-4 w-4" />
            </span>
            <p className="text-slate-700">{t.message}</p>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function Skeleton({ rows = 6 }) {
  return (
    <Card className="p-4">
      <div className="animate-pulse space-y-3">
        <div className="h-9 w-1/3 rounded-lg bg-slate-100" />
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 rounded-lg bg-slate-100" />
        ))}
      </div>
    </Card>
  );
}

export function EmptyState({ title = "Data tidak ditemukan", description, action }) {
  return (
    <div className="flex flex-col items-center px-4 py-14 text-center">
      <span className="rounded-full bg-slate-100 p-3 text-slate-400"><Icon name="inbox" className="h-6 w-6" /></span>
      <p className="mt-3 text-sm font-medium text-slate-700">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <Card className="flex flex-col items-center px-4 py-12 text-center">
      <span className="rounded-full bg-red-50 p-3 text-red-500"><Icon name="alert" className="h-6 w-6" /></span>
      <p className="mt-3 text-sm font-medium text-slate-800">Gagal memuat data</p>
      <p className="mt-1 max-w-md text-sm text-slate-500">{message}</p>
      {onRetry && <Button variant="secondary" icon="refresh" className="mt-4" onClick={onRetry}>Coba lagi</Button>}
    </Card>
  );
}
