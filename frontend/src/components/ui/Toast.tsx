import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { CheckCircle, XCircle, X } from 'lucide-react';

const ToastContext = createContext<{ showToast: (message: string, type?: 'success' | 'error') => void } | null>(null);

const STYLES = {
  success: { icon: CheckCircle, iconClass: 'text-green-400' },
  error:   { icon: XCircle,     iconClass: 'text-red-400'   },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; message: string; type: 'success' | 'error' }[]>([]);

  function showToast(message: string, type: 'success' | 'error' = 'success') {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  }

  function dismiss(id: number) {
    setToasts(prev => prev.filter(t => t.id !== id));
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 items-end pointer-events-none">
        {toasts.map(toast => {
          const { icon: Icon, iconClass } = STYLES[toast.type];
          return (
            <div
              key={toast.id}
              className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 shadow-2xl animate-slide-in-right pointer-events-auto"
            >
              <Icon size={15} className={`${iconClass} shrink-0`} />
              <span className="text-sm text-white">{toast.message}</span>
              <button
                onClick={() => dismiss(toast.id)}
                className="ml-2 text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
