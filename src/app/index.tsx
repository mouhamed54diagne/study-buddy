import * as Notifications from "expo-notifications";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ensurePermission, parseTime, scheduleReminder, When } from "../reminders";
import { SUBJECTS } from "../subjects";

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[s.chip, selected && s.chipOn]}>
      <Text style={selected ? s.chipTextOn : undefined}>{label}</Text>
    </Pressable>
  );
}

const WHENS = [
  { key: "10s", label: "In 10 s" },
  { key: "1h", label: "In 1 hour" },
  { key: "daily", label: "Every day" },
];

export default function Index() {
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [whenKey, setWhenKey] = useState("10s");
  const [time, setTime] = useState("20:00");
  const [notice, setNotice] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [pending, setPending] = useState<Notifications.NotificationRequest[]>([]);

  const refresh = useCallback(async () => {
    if (Platform.OS === "web") return; // notifications don't work on web
    setPending(await Notifications.getAllScheduledNotificationsAsync());
  }, []);

  // Refresh on focus + when a notification is received (one-time reminders disappear)
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === "web") return;
      refresh();
      const sub = Notifications.addNotificationReceivedListener(() => {
        refresh();
      });
      return () => sub.remove();
    }, [refresh])
  );

  async function onSchedule() {
    setNotice(null);
    setBlocked(false);

    if (Platform.OS === "web") {
      setNotice("Notifications don't work in the browser. Open the app in Expo Go on your phone.");
      return;
    }

    let when: When;
    if (whenKey === "10s") when = { kind: "in", seconds: 10 };
    else if (whenKey === "1h") when = { kind: "in", seconds: 3600 };
    else {
      const t = parseTime(time);
      if (!t) {
        setNotice("Write the time as HH:MM, for example 20:30.");
        return; // no permission asked
      }
      when = { kind: "daily", ...t };
    }

    const perm = await ensurePermission();
    if (perm === "denied") {
      setNotice("Reminders need notifications. Tap Schedule to be asked again.");
      return;
    }
    if (perm === "blocked") {
      setNotice("Notifications are blocked. Enable them in Settings.");
      setBlocked(true);
      return;
    }

    await scheduleReminder(subject, when);
    await refresh();
  }

  return (
    <View style={s.screen}>
      <Text style={s.h}>Subject</Text>
      <View style={s.row}>
        {SUBJECTS.map((x) => (
          <Chip key={x} label={x} selected={x === subject} onPress={() => setSubject(x)} />
        ))}
      </View>

      <Text style={s.h}>When</Text>
      <View style={s.row}>
        {WHENS.map((w) => (
          <Chip
            key={w.key}
            label={w.label}
            selected={w.key === whenKey}
            onPress={() => setWhenKey(w.key)}
          />
        ))}
      </View>

      {whenKey === "daily" && (
        <TextInput
          style={s.input}
          value={time}
          onChangeText={setTime}
          placeholder="HH:MM"
          keyboardType="numbers-and-punctuation"
        />
      )}

      <Pressable style={s.button} onPress={onSchedule}>
        <Text style={s.buttonText}>Schedule</Text>
      </Pressable>

      {notice && <Text style={s.notice}>{notice}</Text>}
      {blocked && (
        <Pressable style={s.button} onPress={() => Linking.openSettings()}>
          <Text style={s.buttonText}>Open Settings</Text>
        </Pressable>
      )}

      <View style={s.titleRow}>
        <Text style={s.h}>Pending ({pending.length})</Text>
        {pending.length > 0 && (
          <Pressable
            onPress={async () => {
              await Notifications.cancelAllScheduledNotificationsAsync();
              await refresh();
            }}
          >
            <Text style={s.link}>Cancel all</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={pending}
        keyExtractor={(r) => r.identifier}
        ListEmptyComponent={<Text>No reminders scheduled.</Text>}
        renderItem={({ item }) => {
          const label = item.content.data?.label;
          return (
            <View style={s.item}>
              <View style={{ flex: 1 }}>
                <Text>{item.content.title}</Text>
                {typeof label === "string" && <Text style={s.sub}>{label}</Text>}
              </View>
              <Pressable
                onPress={async () => {
                  await Notifications.cancelScheduledNotificationAsync(item.identifier);
                  await refresh();
                }}
              >
                <Text style={s.link}>Cancel</Text>
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, padding: 16, paddingTop: 60, gap: 8 },
  h: { fontSize: 18, fontWeight: "600", marginTop: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: "#888",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipOn: { backgroundColor: "#2563eb", borderColor: "#2563eb" },
  chipTextOn: { color: "white" },
  input: { borderWidth: 1, borderColor: "#888", borderRadius: 8, padding: 8 },
  button: {
    backgroundColor: "#2563eb",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { color: "white", fontWeight: "600" },
  notice: { color: "#b45309" },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sub: { color: "#666" },
  link: { color: "#2563eb" },
});