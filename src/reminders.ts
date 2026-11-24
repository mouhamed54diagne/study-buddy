import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export type PermissionResult = "granted" | "denied" | "blocked";

export async function ensurePermission(): Promise<PermissionResult> {
  // TODO 1: the channel must exist BEFORE asking (Android 13+)
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", {
      name: "Study reminders",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  // TODO 2: current permission
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return "granted";
  if (!current.canAskAgain) return "blocked";

  // TODO 3: ask
  const asked = await Notifications.requestPermissionsAsync();
  if (asked.granted) return "granted";
  return asked.canAskAgain ? "denied" : "blocked";
}

export type When =
  | { kind: "in"; seconds: number }
  | { kind: "daily"; hour: number; minute: number };

const pad = (n: number) => String(n).padStart(2, "0");

export function describe(when: When): string {
  if (when.kind === "in") {
    return when.seconds < 60
      ? `In ${when.seconds} s`
      : `In ${Math.round(when.seconds / 60)} min`;
  }
  return `Every day at ${pad(when.hour)}:${pad(when.minute)}`;
}

export function scheduleReminder(subject: string, when: When): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Time to study ${subject}`,
      body: "Open Study Buddy and get started.",
      data: { subject, label: describe(when) },
    },
    trigger:
      when.kind === "in"
        ? {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: when.seconds,
            channelId: "reminders",
          }
        : {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: when.hour,
            minute: when.minute,
            channelId: "reminders",
          },
  });
}

// "20:30" -> { hour: 20, minute: 30 }; anything else -> null
export function parseTime(text: string): { hour: number; minute: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}