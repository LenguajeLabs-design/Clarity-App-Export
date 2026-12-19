import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { BriefSettings } from "./briefSettings";
import type { BriefContent } from "./morningBriefContent";

export { buildBriefContent } from "./morningBriefContent";

export const BRIEF_ID = "clarity-morning-brief";
export const BRIEF_CHANNEL = "morning-brief";
const PERMISSION_REQUESTED_KEY = "clarity_brief_permission_requested";
const BRIEF_DATA = { url: "/today" };
let permissionRequest: Promise<boolean> | null = null;

export async function getBriefPermission(): Promise<"granted" | "undetermined" | "denied" | null> {
  if (Platform.OS === "web") return null;

  try {
    const permission = await Notifications.getPermissionsAsync();
    if (permission.granted) return "granted";
    if (!permission.canAskAgain) return "denied";

    if (Platform.OS === "android") {
      // SDK 54 can report denied before the first Android prompt.
      const alreadyRequested = await AsyncStorage.getItem(PERMISSION_REQUESTED_KEY);
      return alreadyRequested ? "denied" : "undetermined";
    }
    return permission.status === "undetermined" ? "undetermined" : "denied";
  } catch (error) {
    console.warn("Couldn't read Morning Brief notification permission", error);
    return null;
  }
}

export async function ensureBriefPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (permissionRequest) return permissionRequest;

  permissionRequest = requestBriefPermission();
  try {
    return await permissionRequest;
  } finally {
    permissionRequest = null;
  }
}

async function requestBriefPermission(): Promise<boolean> {
  const status = await getBriefPermission();
  if (status !== "undetermined") return status === "granted";

  try {
    await ensureBriefChannel();
    const permission = await Notifications.requestPermissionsAsync();
    if (Platform.OS === "android") {
      await AsyncStorage.setItem(PERMISSION_REQUESTED_KEY, "true").catch((error) => {
        console.warn("Couldn't save the Morning Brief permission decision", error);
      });
    }
    return permission.granted;
  } catch (error) {
    console.warn("Couldn't request Morning Brief notification permission", error);
    return false;
  }
}

export async function ensureBriefChannel(): Promise<void> {
  if (Platform.OS !== "android") return;

  try {
    await Notifications.setNotificationChannelAsync(BRIEF_CHANNEL, {
      name: "Morning brief",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  } catch (error) {
    console.warn("Couldn't create the Morning Brief notification channel", error);
  }
}

// Finish each cancel-and-replace before another update or disable can run.
let scheduledBriefUpdates = Promise.resolve();
function queueBriefUpdate(update: () => Promise<void>): Promise<void> {
  const result = scheduledBriefUpdates.then(update);
  scheduledBriefUpdates = result.catch(() => {});
  return result;
}

export async function scheduleMorningBrief(content: BriefContent, settings: BriefSettings): Promise<void> {
  if (Platform.OS === "web") return;

  await queueBriefUpdate(async () => {
    try {
      await ensureBriefChannel();
      await Notifications.cancelScheduledNotificationAsync(BRIEF_ID);
      await Notifications.scheduleNotificationAsync({
        identifier: BRIEF_ID,
        content: { ...content, data: BRIEF_DATA },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: settings.hour,
          minute: settings.minute,
          channelId: BRIEF_CHANNEL,
        },
      });
    } catch (error) {
      console.warn("Couldn't schedule the Morning Brief", error);
      throw error;
    }
  });
}

export async function cancelMorningBrief(): Promise<void> {
  if (Platform.OS === "web") return;

  await queueBriefUpdate(async () => {
    try {
      await Notifications.cancelScheduledNotificationAsync(BRIEF_ID);
    } catch (error) {
      console.warn("Couldn't cancel the Morning Brief", error);
    }
  });
}

export async function sendBriefNow(content: BriefContent): Promise<void> {
  if (Platform.OS === "web") return;

  try {
    await ensureBriefChannel();
    await Notifications.scheduleNotificationAsync({
      content: { ...content, data: BRIEF_DATA },
      trigger: Platform.OS === "android" ? { channelId: BRIEF_CHANNEL } : null,
    });
  } catch (error) {
    console.warn("Couldn't send the Morning Brief test notification", error);
  }
}
