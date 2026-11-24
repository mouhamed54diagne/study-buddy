import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { scheduleReminder } from "../../reminders";
import { isSubject } from "../../subjects";

export default function SubjectScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const [snoozed, setSnoozed] = useState(false);

  if (!isSubject(name)) {
    return (
      <View style={s.c}>
        <Text>Unknown subject.</Text>
      </View>
    );
  }

  return (
    <View style={s.c}>
      <Text style={s.t}>Time to study {name} 📚</Text>

      <Pressable style={s.b} onPress={() => router.back()}>
        <Text style={s.bt}>Start</Text>
      </Pressable>

      <Pressable
        style={[s.b, snoozed && { opacity: 0.5 }]}
        disabled={snoozed}
        onPress={async () => {
          await scheduleReminder(name, { kind: "in", seconds: 600 });
          setSnoozed(true);
        }}
      >
        <Text style={s.bt}>Snooze 10 minutes</Text>
      </Pressable>

      {snoozed && <Text>Snoozed for 10 minutes</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  t: { fontSize: 22, fontWeight: "600" },
  b: { backgroundColor: "#2563eb", padding: 12, borderRadius: 8 },
  bt: { color: "white", fontWeight: "600" },
});