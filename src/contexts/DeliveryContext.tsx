import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from "react";
import {
  DELIVERY_SETTINGS_CHANGED_EVENT,
  loadDeliverySettings,
  resetDeliverySettings,
  saveDeliverySettings,
  type DeliveryMode,
  type DeliverySettings,
} from "@/config/delivery";

interface DeliveryContextValue {
  mode: DeliveryMode;
  setMode: (mode: DeliveryMode) => void;
  isPickup: boolean;
  settings: DeliverySettings;
  updateSettings: (partial: Partial<DeliverySettings>) => void;
  resetSettings: () => void;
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
  const [settings, setSettings] = useState<DeliverySettings>(loadDeliverySettings);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Armazenamento indisponível: ignora.
    }
  }, [mode]);

  // As configurações podem ser salvas no painel do admin (outra rota
  // ou outra aba): recarrega sempre que houver aviso de mudança.
  useEffect(() => {
    const reload = () => setSettings(loadDeliverySettings());
    window.addEventListener(DELIVERY_SETTINGS_CHANGED_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(DELIVERY_SETTINGS_CHANGED_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, []);

  const updateSettings = useCallback((partial: Partial<DeliverySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveDeliverySettings(next);
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    resetDeliverySettings();
    setSettings(loadDeliverySettings());
  }, []);

  const value = useMemo<DeliveryContextValue>(
    () => ({
      mode,
      setMode: setModeState,
      isPickup: mode === "retirada",
      settings,
      updateSettings,
      resetSettings,
    }),
    [mode, settings, updateSettings, resetSettings]
  );

  return <DeliveryContext.Provider value={value}>{children}</DeliveryContext.Provider>;
}
