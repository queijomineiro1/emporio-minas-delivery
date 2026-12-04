import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from "react";
import {
  DELIVERY_SETTINGS_CHANGED_EVENT,
  activePickupStores,
  defaultPickupStore,
  loadDeliverySettings,
  pickupStoreById,
  regionStore,
  resetDeliverySettings,
  saveDeliverySettings,
  type DeliveryMode,
  type DeliverySettings,
  type PickupStore,
} from "@/config/delivery";

interface DeliveryContextValue {
  mode: DeliveryMode;
  setMode: (mode: DeliveryMode) => void;
  isPickup: boolean;
  settings: DeliverySettings;
  updateSettings: (partial: Partial<DeliverySettings>) => void;
  resetSettings: () => void;
  /** Região escolhida no campo "Onde você está?" da vitrine
   *  (opcional, lembrada neste navegador). Sem região, null. */
  region: string | null;
  setRegion: (region: string | null) => void;
  /** Loja de retirada escolhida (id) e a loja resolvida. Sem loja
   *  ativa, pickupStore é null e a retirada usa o endereço único
   *  antigo (legado). */
  pickupStoreId: string | null;
  setPickupStoreId: (id: string) => void;
  pickupStore: PickupStore | null;
}

const DeliveryContext = createContext<DeliveryContextValue | null>(null);

const STORAGE_KEY = "emporio-delivery-mode";
const PICKUP_STORE_STORAGE_KEY = "emporio-delivery-pickup-store";
const REGION_STORAGE_KEY = "emporio-delivery-region";

function loadRegion(): string | null {
  try {
    const raw = localStorage.getItem(REGION_STORAGE_KEY);
    return raw ? raw : null;
  } catch {
    return null;
  }
}

function loadPickupStoreId(): string | null {
  try {
    const raw = localStorage.getItem(PICKUP_STORE_STORAGE_KEY);
    return raw ? raw : null;
  } catch {
    return null;
  }
}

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
  const [pickupStoreId, setPickupStoreIdState] = useState<string | null>(loadPickupStoreId);
  const [region, setRegionState] = useState<string | null>(loadRegion);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Armazenamento indisponível: ignora.
    }
  }, [mode]);

  useEffect(() => {
    try {
      if (pickupStoreId) {
        localStorage.setItem(PICKUP_STORE_STORAGE_KEY, pickupStoreId);
      } else {
        localStorage.removeItem(PICKUP_STORE_STORAGE_KEY);
      }
    } catch {
      // Armazenamento indisponível: ignora.
    }
  }, [pickupStoreId]);

  useEffect(() => {
    try {
      if (region) {
        localStorage.setItem(REGION_STORAGE_KEY, region);
      } else {
        localStorage.removeItem(REGION_STORAGE_KEY);
      }
    } catch {
      // Armazenamento indisponível: ignora.
    }
  }, [region]);

  // A loja escolhida: a salva, quando ainda existe e está ativa;
  // senão, a loja mais perto da região escolhida (quando houver);
  // senão, a loja padrão (SQSW 300). Sem loja ativa, null. A loja
  // salva pelo cliente sempre vence o mapeamento: trocar a região
  // pré-seleciona a loja mais perto, mas o cliente pode trocar
  // para qualquer uma das 3 depois.
  const pickupStore = useMemo<PickupStore | null>(() => {
    const saved = pickupStoreById(settings, pickupStoreId);
    if (saved && saved.active) return saved;
    const mapped = regionStore(settings, region);
    if (mapped) return mapped;
    return defaultPickupStore(settings);
  }, [settings, pickupStoreId, region]);

  const setPickupStoreId = useCallback((id: string) => {
    setPickupStoreIdState(id);
  }, []);

  const setRegion = useCallback((next: string | null) => {
    setRegionState(next);
  }, []);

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
      pickupStoreId: pickupStore?.id ?? null,
      setPickupStoreId,
      pickupStore,
      region,
      setRegion,
    }),
    [mode, settings, updateSettings, resetSettings, pickupStore, setPickupStoreId, region, setRegion]
  );

  return <DeliveryContext.Provider value={value}>{children}</DeliveryContext.Provider>;
}
