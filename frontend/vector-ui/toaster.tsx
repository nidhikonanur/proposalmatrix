import { createContext, useContext, useMemo, useState } from "react";

type ToastVariant = "default" | "destructive";

type ToastItem = {
  id: number;
  title?: string;
  description?: string;
  variant?: ToastVariant;
};

type ToastInput = Omit<ToastItem, "id">;

type ToastContextValue = {
  toast: (input: ToastInput) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  const value = useMemo(
    () => ({
      toast: (input: ToastInput) => {
        const item = { id: Date.now() + Math.random(), ...input };
        setItems((current) => [...current, item].slice(-3));
        window.setTimeout(() => {
          setItems((current) => current.filter((entry) => entry.id !== item.id));
        }, 3000);
      }
    }),
    []
  );

  return (
    <ToastContext.Provider value={value}>
      <div
        style={{
          position: "fixed",
          right: 16,
          bottom: 16,
          zIndex: 2000,
          display: "flex",
          flexDirection: "column",
          gap: 10
        }}
      >
        {items.map((item) => (
          <div
            key={item.id}
            style={{
              background: item.variant === "destructive" ? "#E8450A" : "#1A1A18",
              color: "#fff",
              padding: "12px 14px",
              borderRadius: 8,
              minWidth: 220,
              boxShadow: "0 10px 25px rgba(0,0,0,0.12)"
            }}
          >
            {item.title && <div style={{ fontWeight: 700, marginBottom: item.description ? 4 : 0 }}>{item.title}</div>}
            {item.description && <div style={{ fontSize: 13, opacity: 0.9 }}>{item.description}</div>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (context) {
    return context;
  }
  return {
    toast: (_input: ToastInput) => undefined
  };
}

export function toast(_input: ToastInput) {
  return undefined;
}
