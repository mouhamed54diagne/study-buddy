import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useFocusEffect } from "expo-router";
import * as Notifications from "expo-notifications";

import { SUBJECTS } from "../subjects";
import {
  describe,
  ensurePermission,
  parseTime,
  scheduleReminder,
  type When
} from "../reminders";

type ReminderChoice = "10s" | "1h" | "daily";

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.selectedChip]}
    >
      <Text style={[styles.chipText, selected && styles.selectedChipText]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const [selectedSubject, setSelectedSubject] = useState<string>("Maths");
  const [selectedWhen, setSelectedWhen] = useState<ReminderChoice>("10s");
  const [time, setTime] = useState("20:00");
  const [pending, setPending] = useState<
    Notifications.NotificationRequest[]
  >([]);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const requests =
        await Notifications.getAllScheduledNotificationsAsync();
      setPending(requests);
    } catch (error) {
      console.error("Unable to refresh reminders:", error);
      setNotice("Unable to load pending reminders.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  useEffect(() => {
    const subscription =
      Notifications.addNotificationReceivedListener(() => {
        // One-time reminders are removed by the operating system after firing.
        void refresh();
      });

    return () => subscription.remove();
  }, [refresh]);

  const handleSchedule = async () => {
    if (loading) return;

    setNotice("");

    // Validate daily time before asking for notification permission.
    let when: When;

    if (selectedWhen === "daily") {
      const parsed = parseTime(time);

      if (!parsed) {
        setNotice("Write the time as HH:MM, for example 20:30.");
        return;
      }

      when = { kind: "daily", hour: parsed.hour, minute: parsed.minute };
    } else {
      when = {
        kind: "in",
        seconds: selectedWhen === "10s" ? 10 : 3600
      };
    }

    setLoading(true);

    try {
      const permission = await ensurePermission();

      if (permission === "denied") {
        setNotice(
          "Reminders need notifications. Tap Schedule to be asked again."
        );
        return;
      }

      if (permission === "blocked") {
        setNotice(
          "Notifications are blocked. Open Settings to enable them."
        );
        return;
      }

      await scheduleReminder(selectedSubject, when);
      setNotice(`${selectedSubject} reminder scheduled: ${describe(when)}.`);
      await refresh();
    } catch (error) {
      console.error("Scheduling error:", error);
      setNotice("Unable to schedule the reminder. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const cancelOne = async (identifier: string) => {
    try {
      await Notifications.cancelScheduledNotificationAsync(identifier);
      await refresh();
    } catch (error) {
      console.error("Cancellation error:", error);
      setNotice("Unable to cancel this reminder.");
    }
  };

  const cancelAll = async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await refresh();
      setNotice("All reminders have been cancelled.");
    } catch (error) {
      console.error("Cancel all error:", error);
      setNotice("Unable to cancel all reminders.");
    }
  };

  const renderReminder = ({
    item
  }: {
    item: Notifications.NotificationRequest;
  }) => {
    const label = item.content.data?.label;
    const safeLabel =
      typeof label === "string" ? label : "Scheduled reminder";

    return (
      <View style={styles.reminderCard}>
        <View style={styles.reminderInfo}>
          <Text style={styles.reminderTitle}>
            {item.content.title || "Study reminder"}
          </Text>
          <Text style={styles.reminderLabel}>{safeLabel}</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => void cancelOne(item.identifier)}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
    );
  };

  const listHeader = (
    <View>
      <Text style={styles.heading}>Ready to study?</Text>
      <Text style={styles.subtitle}>
        Choose a subject and schedule your reminder.
      </Text>

      <Text style={styles.sectionTitle}>Choose a subject</Text>
      <View style={styles.chipRow}>
        {SUBJECTS.map((subject) => (
          <Chip
            key={subject}
            label={subject}
            selected={selectedSubject === subject}
            onPress={() => setSelectedSubject(subject)}
          />
        ))}
      </View>

      <Text style={styles.sectionTitle}>When?</Text>
      <View style={styles.chipRow}>
        <Chip
          label="In 10 s"
          selected={selectedWhen === "10s"}
          onPress={() => setSelectedWhen("10s")}
        />
        <Chip
          label="In 1 hour"
          selected={selectedWhen === "1h"}
          onPress={() => setSelectedWhen("1h")}
        />
        <Chip
          label="Every day"
          selected={selectedWhen === "daily"}
          onPress={() => setSelectedWhen("daily")}
        />
      </View>

      {selectedWhen === "daily" && (
        <View style={styles.timeContainer}>
          <Text style={styles.inputLabel}>Reminder time (HH:MM)</Text>
          <TextInput
            value={time}
            onChangeText={setTime}
            placeholder="20:00"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            style={styles.input}
            accessibilityLabel="Daily reminder time"
          />
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => void handleSchedule()}
        disabled={loading}
        style={[styles.scheduleButton, loading && styles.disabledButton]}
      >
        <Text style={styles.scheduleButtonText}>
          {loading ? "Scheduling..." : "Schedule"}
        </Text>
      </Pressable>

      {notice !== "" && (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>{notice}</Text>
          {notice.includes("Open Settings") && (
            <Pressable
              accessibilityRole="button"
              onPress={() => void Linking.openSettings()}
              style={styles.settingsButton}
            >
              <Text style={styles.settingsButtonText}>Open Settings</Text>
            </Pressable>
          )}
        </View>
      )}

      <View style={styles.pendingHeader}>
        <Text style={styles.sectionTitle}>Pending ({pending.length})</Text>
        {pending.length > 0 && (
          <Pressable
            accessibilityRole="button"
            onPress={() => void cancelAll()}
          >
            <Text style={styles.cancelAllText}>Cancel all</Text>
          </Pressable>
        )}
      </View>
    </View>
  );

  return (
    <FlatList
      data={pending}
      keyExtractor={(item) => item.identifier}
      renderItem={renderReminder}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={
        <Text style={styles.emptyText}>No reminders scheduled.</Text>
      }
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    />
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  heading: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#172554",
    marginTop: 12
  },
  subtitle: {
    fontSize: 15,
    color: "#64748B",
    marginTop: 6,
    marginBottom: 24
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#172554",
    marginBottom: 12
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 24
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF"
  },
  selectedChip: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB"
  },
  chipText: { color: "#334155", fontWeight: "600" },
  selectedChipText: { color: "#FFFFFF" },
  timeContainer: { marginBottom: 20 },
  inputLabel: {
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: "#172554"
  },
  scheduleButton: {
    backgroundColor: "#2563EB",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 16
  },
  disabledButton: { opacity: 0.6 },
  scheduleButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold"
  },
  noticeBox: {
    backgroundColor: "#DBEAFE",
    padding: 14,
    borderRadius: 10,
    marginBottom: 20
  },
  noticeText: { color: "#1E3A8A", lineHeight: 21 },
  settingsButton: {
    marginTop: 10,
    alignSelf: "flex-start",
    backgroundColor: "#1D4ED8",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8
  },
  settingsButtonText: { color: "#FFFFFF", fontWeight: "bold" },
  pendingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10
  },
  cancelAllText: {
    color: "#DC2626",
    fontWeight: "bold",
    marginBottom: 12
  },
  emptyText: {
    color: "#64748B",
    textAlign: "center",
    paddingVertical: 22
  },
  reminderCard: {
    backgroundColor: "#FFFFFF",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E2E8F0"
  },
  reminderInfo: { flex: 1, paddingRight: 8 },
  reminderTitle: {
    color: "#172554",
    fontWeight: "bold",
    fontSize: 15
  },
  reminderLabel: { color: "#64748B", marginTop: 5 },
  cancelButton: {
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9
  },
  cancelText: { color: "#B91C1C", fontWeight: "bold" }
});
