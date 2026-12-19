import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { useAppData } from "@/context/AppDataContext";
import { useBriefSettings } from "@/lib/briefSettings";
import { buildBriefContent, cancelMorningBrief, scheduleMorningBrief } from "@/lib/morningBrief";

export function MorningBriefScheduler() {
  const { items, isLoaded } = useAppData();
  const { settings, isLoaded: settingsLoaded } = useBriefSettings();
  const { enabled } = settings;
  const lastScheduled = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS === "web" || !settingsLoaded || enabled) return;
    lastScheduled.current = null;
    void cancelMorningBrief();
  }, [enabled, settingsLoaded]);

  useEffect(() => {
    if (Platform.OS === "web" || !settingsLoaded || !enabled || !isLoaded) return;

    let active = true;
    const timer = setTimeout(async () => {
      const content = buildBriefContent(items);
      const key = JSON.stringify([content.title, content.body, settings.hour, settings.minute]);
      if (key === lastScheduled.current) return;

      lastScheduled.current = null;
      try {
        await scheduleMorningBrief(content, settings);
        if (active) lastScheduled.current = key;
      } catch {
        // The notification helper logged the error. A later update can retry.
      }
    }, 2000);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [enabled, items, isLoaded, settings, settingsLoaded]);

  return null;
}
