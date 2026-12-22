import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export type PermissionResult = "granted" | "denied" | "blocked";

export type When =
  | { kind: "in"; seconds: number }
  | { kind: "daily"; hour: number; minute: number };

/**
 * Creates the Android notification channel before requesting permission.
 * This is important on Android 13 and later.
 */
export async function ensurePermission(): Promise<PermissionResult> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", {
      name: "Study reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#2563EB"
    });
  }

  const current = await Notifications.getPermissionsAsync();

  if (current.granted) {
    return "granted";
  }

  if (!current.canAskAgain) {
    return "blocked";
  }

  const requested = await Notifications.requestPermissionsAsync();

  if (requested.granted) {
    return "granted";
  }

  return requested.canAskAgain ? "denied" : "blocked";
}

export function describe(when: When): string {
  if (when.kind === "in") {
    if (when.seconds === 3600) {
      return "In 60 min";
    }
    return `In ${when.seconds} s`;
  }

  const hour = String(when.hour).padStart(2, "0");
  const minute = String(when.minute).padStart(2, "0");
  return `Every day at ${hour}:${minute}`;
}

export async function scheduleReminder(
  subject: string,
  when: When
): Promise<string> {
  const trigger: Notifications.NotificationTriggerInput =
    when.kind === "in"
      ? {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: when.seconds,
          channelId: "reminders"
        }
      : {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: when.hour,
          minute: when.minute,
          channelId: "reminders"
        };

  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Time to study ${subject}`,
      body: `It's time to focus on ${subject}. Open Study Buddy and start learning!`,
      data: {
        subject,
        label: describe(when)
      },
      sound: true
    },
    trigger
  });
}

/** Converts a valid HH:MM value into hour/minute, otherwise returns null. */
export function parseTime(
  text: string
): { hour: number; minute: number } | null {
  const match = text.trim().match(/^(\d{1,2}):(\d{2})$/);

  if (!match) {
    return null;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }

  return { hour, minute };
}
