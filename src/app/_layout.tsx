import React, { useCallback, useEffect } from "react";
import { Stack, useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { isSubject } from "../subjects";

// This policy is registered once when the root layout module is loaded.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

export default function RootLayout() {
  const router = useRouter();

  const openFrom = useCallback(
    (notification: Notifications.Notification) => {
      const subject = notification.request.content.data?.subject;

      // Notification data is external input: validate it before navigation.
      if (isSubject(subject)) {
        router.push({
          pathname: "/subject/[name]",
          params: { name: subject }
        });
      }
    },
    [router]
  );

  useEffect(() => {
    let active = true;

    const handleInitialResponse = async () => {
      const response =
        await Notifications.getLastNotificationResponseAsync();

      if (active && response) {
        openFrom(response.notification);
        await Notifications.clearLastNotificationResponseAsync();
      }
    };

    void handleInitialResponse();

    const subscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        openFrom(response.notification);
      });

    return () => {
      active = false;
      subscription.remove();
    };
  }, [openFrom]);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#FFFFFF" },
        headerTintColor: "#172554",
        contentStyle: { backgroundColor: "#F3F4F6" }
      }}
    >
      <Stack.Screen name="index" options={{ title: "Study Buddy" }} />
      <Stack.Screen
        name="subject/[name]"
        options={{ title: "Study Session" }}
      />
    </Stack>
  );
}
