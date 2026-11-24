import * as Notifications from "expo-notifications";
import { Stack, router } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";
import { isSubject } from "../subjects";

// Outside the component: runs once, when the file is loaded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function openFrom(notification: Notifications.Notification) {
  const subject = notification.request.content.data?.subject;
  if (isSubject(subject)) {
    router.push({ pathname: "/subject/[name]", params: { name: subject } });
  }
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === "web") return; // notifications don't work on web

    // The tap that STARTED the app
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      openFrom(last.notification);
      Notifications.clearLastNotificationResponse();
    }

    // Taps while the app is running
    const sub = Notifications.addNotificationResponseReceivedListener((r) =>
      openFrom(r.notification)
    );
    return () => sub.remove();
  }, []);

  return <Stack />;
}