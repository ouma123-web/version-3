import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from "react";
import { CheckCircle, AlertCircle } from "lucide-react";

export interface Toast {
  id: string;
  message: string;
  type: "success" | "error";
}

interface NotificationContextType {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
}

export const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
  children: ReactNode;
}

const ToastComponent: React.FC<{ toast: Toast; onClose: (id: string) => void }> = ({ toast, onClose }) => {
  const DURATION = 4000; // 4 seconds
  const [progress, setProgress] = useState(0);
  const [isDismissing, setIsDismissing] = useState(false);
  const [hasAppeared, setHasAppeared] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const animationFrameRef = useRef<number | null>(null);
  const dismissTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleDismiss = useCallback(() => {
    setIsDismissing((prev) => {
      if (prev) return prev; // Already dismissing, don't do anything
      
      // Stop all timers and progress updates
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      
      // Wait for fadeOut animation to complete before removing
      dismissTimeoutRef.current = setTimeout(() => {
        onClose(toast.id);
      }, 300); // Match fadeOut animation duration
      
      return true; // Set isDismissing to true
    });
  }, [toast.id, onClose]);

  // Initialize on mount
  useEffect(() => {
    startTimeRef.current = Date.now();
    setProgress(0);
    setIsDismissing(false);
    setHasAppeared(false);

    // Mark as appeared after slideIn animation completes
    const appearTimeout = setTimeout(() => {
      setHasAppeared(true);
    }, 300); // Match slideIn animation duration

    let isCancelled = false;

    const updateProgress = () => {
      if (isCancelled) return;
      
      const now = Date.now();
      const elapsed = now - startTimeRef.current;
      const newProgress = Math.min((elapsed / DURATION) * 100, 100);
      
      setProgress(newProgress);

      if (newProgress >= 100) {
        handleDismiss();
        return;
      }

      animationFrameRef.current = requestAnimationFrame(updateProgress);
    };

    // Start progress updates after a small delay to let slideIn complete
    const progressStartTimeout = setTimeout(() => {
      if (!isCancelled) {
        animationFrameRef.current = requestAnimationFrame(updateProgress);
      }
    }, 300);

    // Fallback timer
    timerRef.current = setTimeout(() => {
      if (!isCancelled) {
        handleDismiss();
      }
    }, DURATION);

    return () => {
      isCancelled = true;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (dismissTimeoutRef.current) {
        clearTimeout(dismissTimeoutRef.current);
      }
      clearTimeout(appearTimeout);
      clearTimeout(progressStartTimeout);
    };
  }, [toast.id, handleDismiss]);

  const handleClick = () => {
    handleDismiss();
  };

  const bgColor = toast.type === "success" ? "bg-green-700" : "bg-red-700";
  const Icon = toast.type === "success" ? CheckCircle : AlertCircle;

  return (
    <>
      <div
        className={`
          ${bgColor} 
          text-white 
          rounded-lg 
          shadow-lg 
          min-w-[300px] 
          max-w-[500px]
          overflow-hidden
          cursor-pointer
          relative
        `}
        onClick={handleClick}
        style={{
          animation: isDismissing ? "slideOut 0.3s ease-in forwards" : hasAppeared ? "none" : "slideIn 0.3s ease-out",
          transform: hasAppeared && !isDismissing ? "translateX(0)" : undefined,
          willChange: "transform, opacity",
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
        }}
      >
        <div className="px-4 py-3 flex items-center gap-3">
          <Icon className="w-5 h-5 flex-shrink-0" />
          <p className="flex-1 text-sm font-medium">{toast.message}</p>
        </div>
        {/* Progress bar - shrinks from right to left */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/30 overflow-hidden">
          <div
            ref={progressRef}
            className="h-full bg-white/60"
            style={{
              width: "100%",
              transform: `translateX(-${progress}%)`,
              transition: "transform 0.05s linear",
            }}
          />
        </div>
      </div>
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes slideOut {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(100%);
            opacity: 0;
          }
        }
      `}</style>
    </>
  );
};

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showSuccess = useCallback((message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type: "success" }]);
  }, []);

  const showError = useCallback((message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type: "error" }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  return (
    <NotificationContext.Provider value={{ showSuccess, showError }}>
      {children}
      <div 
        className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none" 
        style={{ maxWidth: "calc(100vw - 2rem)" }}
      >
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastComponent toast={toast} onClose={removeToast} />
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotification must be used within NotificationProvider");
  }
  return context;
};

