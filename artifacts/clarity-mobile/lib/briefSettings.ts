import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, createElement, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

export interface BriefSettings {
  enabled: boolean;
  hour: number;
  minute: number;
}

export const DEFAULT_BRIEF_SETTINGS: BriefSettings = { enabled: false, hour: 7, minute: 0 };
const SETTINGS_KEY = "clarity_brief_settings";

const BriefSettingsContext = createContext<{
  settings: BriefSettings;
  setSettings: (updates: Partial<BriefSettings>) => void;
  isLoaded: boolean;
} | null>(null);

export function BriefSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_BRIEF_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSettings() {
      try {
        const stored = await AsyncStorage.getItem(SETTINGS_KEY);
        if (!active || !stored) return;
        const saved: Partial<BriefSettings> | null = JSON.parse(stored);
        if (!saved) return;
        const { enabled, hour, minute } = saved;
        setSettings({
          enabled: enabled === true,
          hour: typeof hour === "number" && Number.isInteger(hour) && hour >= 0 && hour < 24
            ? hour : DEFAULT_BRIEF_SETTINGS.hour,
          minute: typeof minute === "number" && Number.isInteger(minute) && minute >= 0 && minute < 60
            ? minute : DEFAULT_BRIEF_SETTINGS.minute,
        });
      } catch (error) {
        console.warn("Couldn't load Morning Brief settings", error);
      } finally {
        if (active) setIsLoaded(true);
      }
    }
    void loadSettings();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    void AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)).catch((error) => {
      console.warn("Couldn't save Morning Brief settings", error);
    });
  }, [isLoaded, settings]);

  return createElement(BriefSettingsContext.Provider, {
    value: {
      settings,
      isLoaded,
      setSettings: (updates) => setSettings((current) => ({ ...current, ...updates })),
    },
  }, children);
}

export function useBriefSettings() {
  const context = useContext(BriefSettingsContext);
  if (!context) throw new Error("useBriefSettings requires BriefSettingsProvider");
  return context;
}
