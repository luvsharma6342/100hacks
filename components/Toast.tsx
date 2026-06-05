"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

interface Toast {
  id: string;
  message: string;
  type?: "success" | "error" | "info";
  duration?: number;
}

interface ToastContextType {
  showToast: (message: string, type?: "success" | "error" | "info", duration?: number) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "success", duration = 3000) => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, message, type, duration }]);
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-55 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onRemove(toast.id);
    }, toast.duration || 3000);
    return () => clearTimeout(timer);
  }, [toast, onRemove]);

  const typeClasses = {
    success: "bg-zinc-900 border-emerald-500/30 text-emerald-400 shadow-emerald-950/10",
    error: "bg-zinc-900 border-red-500/30 text-red-400 shadow-red-950/10",
    info: "bg-zinc-900 border-violet-500/30 text-violet-400 shadow-violet-950/10",
  };

  const iconColors = {
    success: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    error: "text-red-400 bg-red-500/10 border-red-500/20",
    info: "text-violet-400 bg-violet-500/10 border-violet-500/20",
  };

  return (
    <div
      className={`pointer-events-auto flex items-center gap-3 px-4 py-3.5 border rounded-xl shadow-xl animate-in slide-in-from-bottom-5 fade-in duration-300 ${
        typeClasses[toast.type || "success"]
      }`}
    >
      {toast.type === "success" && (
        <div className={`p-1.5 rounded-full border ${iconColors.success}`}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            stroke="currentColor"
            className="w-4 h-4"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
        </div>
      )}
      {toast.type === "error" && (
        <div className={`p-1.5 rounded-full border ${iconColors.error}`}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            stroke="currentColor"
            className="w-4 h-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
            />
          </svg>
        </div>
      )}
      {toast.type === "info" && (
        <div className={`p-1.5 rounded-full border ${iconColors.info}`}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            stroke="currentColor"
            className="w-4 h-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m11.25 11.25.041-.02a.75.75 0 1 1 1.085 1.085l-.04.02-.041.02a.75.75 0 0 1-1.085-1.085l.04-.02Zm0 0a.75.75 0 1 0-.03-1.47.75.75 0 0 0 .03 1.47ZM12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Z"
            />
          </svg>
        </div>
      )}
      <span className="text-sm font-semibold text-zinc-100">{toast.message}</span>
      <button
        onClick={() => onRemove(toast.id)}
        className="ml-auto text-zinc-500 hover:text-zinc-300 transition-colors p-1 cursor-pointer"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          className="w-3.5 h-3.5"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
