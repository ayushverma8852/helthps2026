import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => dismiss(id), 4200);
  }, [dismiss]);

  const toast = {
    success: (m) => notify(m, 'success'),
    error: (m) => notify(m, 'error'),
    info: (m) => notify(m, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => {
          const styles = {
            success: {
              wrap: 'bg-white/95 backdrop-blur border-[#A7F3D0] text-[#064E3B]',
              icon: 'text-[#059669]',
              bar: 'bg-[#10B981]',
              badge: 'bg-[#ECFDF5]',
            },
            error: {
              wrap: 'bg-white/95 backdrop-blur border-red-200 text-[#7F1D1D]',
              icon: 'text-[#DC2626]',
              bar: 'bg-[#DC2626]',
              badge: 'bg-[#FEF2F2]',
            },
            info: {
              wrap: 'bg-white/95 backdrop-blur border-[#CCFBF1] text-[#0B2336]',
              icon: 'text-[#0D9488]',
              bar: 'bg-[#0D9488]',
              badge: 'bg-[#F0FDFA]',
            },
          }[t.type] || {
            wrap: 'bg-white/95 backdrop-blur border-[#E2E8F0] text-[#0F172A]',
            icon: 'text-[#0D9488]',
            bar: 'bg-[#0D9488]',
            badge: 'bg-[#F0FDFA]',
          };
          const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto relative overflow-hidden flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-sm hn-toast-in ${styles.wrap}`}
              style={{ boxShadow: '0 14px 30px -10px rgba(11, 35, 54, 0.2), 0 2px 6px rgba(15, 23, 42, 0.06)' }}
              role="status"
            >
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${styles.badge}`}>
                <Icon className={`h-4 w-4 ${styles.icon}`} />
              </span>
              <span className="flex-1 text-[13px] font-medium leading-snug">{t.message}</span>
              <button onClick={() => dismiss(t.id)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition" aria-label="Dismiss">
                <X className="h-3.5 w-3.5" />
              </button>
              <span className={`hn-toast-bar absolute inset-x-0 bottom-0 h-[2px] opacity-65 ${styles.bar}`} aria-hidden="true" />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
