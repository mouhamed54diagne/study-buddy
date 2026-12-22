import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { isSubject } from "../../subjects";
import { scheduleReminder } from "../../reminders";

export default function SubjectScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const subject = Array.isArray(name) ? name[0] : name;
  const validSubject = isSubject(subject);

  const [snoozed, setSnoozed] = useState(false);
  const [message, setMessage] = useState("");

  const handleSnooze = async () => {
    if (!validSubject || snoozed) return;

    try {
      // Permission was granted when the original reminder was scheduled.
      await scheduleReminder(subject, { kind: "in", seconds: 600 });
      setSnoozed(true);
      setMessage("Snoozed for 10 minutes.");
    } catch (error) {
      console.error("Snooze error:", error);
      setMessage("Unable to snooze this reminder.");
    }
  };

  if (!validSubject) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Unknown subject.</Text>
        <Pressable onPress={() => router.back()} style={styles.button}>
          <Text style={styles.buttonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>📚</Text>
      <Text style={styles.title}>Time to study {subject} 📚</Text>
      <Text style={styles.subtitle}>
        Stay focused and make progress!
      </Text>

      <Pressable onPress={() => router.back()} style={styles.button}>
        <Text style={styles.buttonText}>Start</Text>
      </Pressable>

      <Pressable
        onPress={() => void handleSnooze()}
        disabled={snoozed}
        style={[styles.snoozeButton, snoozed && styles.disabledButton]}
      >
        <Text style={styles.snoozeText}>
          {snoozed ? "Snoozed" : "Snooze 10 minutes"}
        </Text>
      </Pressable>

      {message !== "" && <Text style={styles.message}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    alignItems: "center",
    justifyContent: "center"
  },
  emoji: { fontSize: 54, marginBottom: 20 },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#172554",
    textAlign: "center"
  },
  subtitle: {
    fontSize: 16,
    color: "#64748B",
    marginTop: 12,
    marginBottom: 30,
    textAlign: "center"
  },
  button: {
    width: "100%",
    backgroundColor: "#2563EB",
    padding: 16,
    borderRadius: 12,
    alignItems: "center"
  },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "bold" },
  snoozeButton: {
    width: "100%",
    marginTop: 12,
    backgroundColor: "#DBEAFE",
    padding: 16,
    borderRadius: 12,
    alignItems: "center"
  },
  snoozeText: {
    color: "#1D4ED8",
    fontSize: 16,
    fontWeight: "bold"
  },
  disabledButton: { opacity: 0.5 },
  message: { marginTop: 18, color: "#166534", fontWeight: "600" }
});
