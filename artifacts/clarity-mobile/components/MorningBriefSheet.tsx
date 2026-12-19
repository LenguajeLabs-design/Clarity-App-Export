import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppData } from "@/context/AppDataContext";
import { useColors } from "@/hooks/useColors";
import { useBriefSettings } from "@/lib/briefSettings";
import { buildBriefContent, ensureBriefPermission, getBriefPermission, sendBriefNow } from "@/lib/morningBrief";

const TIMES = [
  { hour: 6, minute: 0 },
  { hour: 6, minute: 30 },
  { hour: 7, minute: 0 },
  { hour: 7, minute: 30 },
  { hour: 8, minute: 0 },
];

export function MorningBriefSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { items, isLoaded: itemsLoaded } = useAppData();
  const { settings, setSettings, isLoaded } = useBriefSettings();
  const [busy, setBusy] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const preview = buildBriefContent(items);

  useEffect(() => {
    if (!visible || busy) return;
    let active = true;
    void getBriefPermission().then((status) => {
      if (active && status !== null) setPermissionDenied(status === "denied");
    });
    return () => { active = false; };
  }, [busy, visible]);

  async function withPermission(onGranted: () => void | Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      if (await ensureBriefPermission()) {
        setPermissionDenied(false);
        await onGranted();
      } else {
        setPermissionDenied((await getBriefPermission()) === "denied");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          accessibilityViewIsModal
          style={[styles.sheet, {
            backgroundColor: colors.card,
            borderTopLeftRadius: colors.radius,
            borderTopRightRadius: colors.radius,
            paddingBottom: insets.bottom + 16,
          }]}
        >
          <View style={[styles.handle, { backgroundColor: colors.mutedForeground }]} />
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>
              Morning brief
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close Morning Brief settings" onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.mutedForeground} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: colors.foreground }]}>Daily notification</Text>
              <Switch
                accessibilityLabel="Morning brief"
                disabled={!isLoaded || busy}
                value={settings.enabled}
                onValueChange={(enabled) => {
                  if (enabled) {
                    void withPermission(() => setSettings({ enabled: true }));
                  } else {
                    setSettings({ enabled: false });
                  }
                }}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.foreground }]}>Time</Text>
              <View style={styles.times}>
                {TIMES.map(({ hour, minute }) => {
                  const label = `${hour}:${String(minute).padStart(2, "0")}`;
                  const selected = settings.hour === hour && settings.minute === minute;
                  return (
                    <Pressable
                      key={label}
                      accessibilityRole="button"
                      accessibilityLabel={`${label} AM`}
                      accessibilityState={{ selected }}
                      disabled={!isLoaded}
                      onPress={() => setSettings({ hour, minute })}
                      style={[styles.chip, {
                        backgroundColor: selected ? colors.primary + "18" : colors.muted,
                        borderColor: selected ? colors.primary : colors.border,
                      }]}
                    >
                      <Text style={[styles.label, { color: selected ? colors.primary : colors.foreground }]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.foreground }]}>Preview</Text>
              <View style={[styles.preview, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <Ionicons name="notifications-outline" size={18} color={colors.primary} />
                <View style={styles.previewText}>
                  <Text style={[styles.previewTitle, { color: colors.foreground }]}>{preview.title}</Text>
                  <Text style={[styles.body, { color: colors.foreground }]}>{preview.body}</Text>
                </View>
              </View>
            </View>
            <View style={styles.section}>
              <Pressable
                accessibilityRole="button"
                disabled={busy || !itemsLoaded}
                onPress={() => void withPermission(() => sendBriefNow(preview))}
                style={[styles.testButton, { backgroundColor: colors.primary, opacity: busy || !itemsLoaded ? 0.6 : 1 }]}
              >
                <Text style={[styles.previewTitle, { color: colors.primaryForeground }]}>Send test now</Text>
              </Pressable>
              {permissionDenied && (
                <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.destructive }]}>
                  {Platform.OS === "android"
                    ? "Notifications are off for Clarity. Turn them on in Android Settings → Apps → Clarity → Notifications."
                    : "Notifications are off for Clarity. Turn them on in Settings → Notifications → Clarity."}
                </Text>
              )}
              <Text style={[styles.body, { color: colors.mutedForeground }]}>
                To see this on your watch, open Mi Fitness → notifications and turn on Clarity. On Xiaomi phones, also set Clarity's battery saver to 'No restrictions' so the alert isn't delayed.
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "#00000066" },
  sheet: { maxHeight: "90%", paddingHorizontal: 20, paddingTop: 10 },
  handle: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, opacity: 0.4 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14 },
  title: { fontFamily: "Inter_600SemiBold", fontSize: 20 },
  content: { gap: 16, paddingBottom: 4 },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  section: { gap: 8 },
  label: { fontFamily: "Inter_500Medium", fontSize: 14 },
  times: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderRadius: 20 },
  preview: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderWidth: 1, borderRadius: 12, padding: 12 },
  previewText: { flex: 1, gap: 4 },
  previewTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  body: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 },
  testButton: { alignItems: "center", justifyContent: "center", minHeight: 44, borderRadius: 10, padding: 10 },
});
