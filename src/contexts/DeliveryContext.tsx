import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DeliveryMode } from "@/config/delivery";

interface DeliveryContextValue {
  mode: DeliveryMode;
  setMode: (mode: DeliveryMode) => void;
  isPickup: boolean;
}

const DeliveryContext = createContext<DeliveryContextValue | null>(null);

const STORAGE_KEY = "emporio-delivery-mode";

function loadMode(): DeliveryMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === "retirada" || raw === "entrega") return raw;
  } catch {
    // Armazenamento indisponível: usa o padrão.
  }
  return "entrega";
}

export function useDelivery() {
  const ctx = useContext(DeliveryContext);
  if (!ctx) throw new Error("useDelivery must be used within DeliveryProvider");
  return ctx;
}

export function DeliveryProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<DeliveryMode>(loadMode);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Armazenamento indisponível: ignora.
    }
  }, [mode]);

  const value = useMemo<DeliveryContextValue>(
    () => ({
      mode,
      setMode: setModeState,
      isPickup: mode === "retirada",
    }),
    [mode]
  );

  return <DeliveryContext.Provider value={value}>{children}</DeliveryContext.Provider>;
}
