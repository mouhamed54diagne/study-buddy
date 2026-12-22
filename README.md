# Study Buddy — Lab 13: Local Notifications

Study Buddy is a React Native application built with Expo. It helps students schedule local notifications to remember their study sessions. All reminders are scheduled locally on the device; no server is required.

## Features

- Choose a subject: Maths, Physics, Mobile, or OOP.
- Schedule a reminder in 10 seconds or 1 hour.
- Schedule a repeating daily reminder at a chosen time.
- View all pending reminders.
- Cancel one reminder or cancel all reminders.
- Open the relevant subject screen by tapping a notification.
- Snooze a reminder for 10 minutes.
- Handle notification taps when the app is foregrounded, backgrounded, or launched from a terminated state.
- Validate notification data and daily time input.

## Tech stack

- React Native
- Expo
- Expo Router
- expo-notifications
- TypeScript

## Getting started

Install dependencies:

```bash
npm install
npx expo install --fix
```

Start the app:

```bash
npx expo start -c
```

Open it on an Android phone using Expo Go or an Android emulator. Local notifications are used; no push-notification server is involved.

## Project structure

```text
src/
├── subjects.ts
├── reminders.ts
└── app/
    ├── _layout.tsx
    ├── index.tsx
    └── subject/
        └── [name].tsx
```

## Important implementation notes

### 1. Why is the permission requested from Schedule?

The app asks for notification permission only when the user chooses to schedule a reminder. This avoids showing a permission dialog before the user understands why notifications are needed and avoids asking on every app launch.

### 2. Why create the Android channel before requesting permission?

On Android 13 and later, the notification channel must exist before the notification permission prompt can be shown. The `reminders` channel is created first with HIGH importance.

### 3. What happens when a notification fires in the foreground?

Without a foreground notification handler, a notification may not be presented as a banner while the app is open. The root layout registers a handler that displays a banner, keeps the notification in the system list, and plays its sound.

### 4. Why read pending reminders from the operating system?

The operating system owns the scheduled notifications and keeps them across app launches. React component state is temporary and can be lost when the process stops. The app therefore calls `getAllScheduledNotificationsAsync()` when the screen gains focus and after scheduling or cancellation.

### 5. Why do daily reminders remain pending after delivery?

A daily notification is a repeating schedule. It remains registered so that it can fire again on the next matching day. A one-time time-interval notification is removed after it fires.

### 6. Why handle both the last response and the response listener?

The response listener handles taps while the app is already running. It cannot by itself handle the tap that launched a terminated app, because that event happened before the listener was registered. The app also checks `getLastNotificationResponseAsync()` on launch and clears the response after handling it.

### 7. Why validate notification data?

Notification data can come from outside the current screen's TypeScript code. The app treats it as `unknown` and checks that the subject is one of the supported values before navigating.

### 8. Why does Snooze not request permission again?

Snooze is available from a subject screen opened by a notification that was previously scheduled through the app. The user has already granted notification permission to schedule that original reminder. Snooze reuses the existing permission.

## Assessment checklist

- [ ] App opens without requesting notification permission.
- [ ] Schedule requests permission when needed.
- [ ] Android notification channel is created before permission request.
- [ ] In 10 s reminder appears in background and foreground.
- [ ] In 1 hour reminder appears in the pending list.
- [ ] Daily reminder accepts valid HH:MM input and rejects invalid input.
- [ ] Pending reminders can be cancelled individually or all at once.
- [ ] Pending list is refreshed on screen focus and after a notification is received.
- [ ] Tapping a notification opens the correct subject screen.
- [ ] Taps are handled when the app is open, in the background, and terminated.
- [ ] Snooze schedules the same subject in 10 minutes.

## Author

Seydina Mouhamed Diagne
