import React, { useEffect, useState } from "react";
import { View, Text, Dimensions, ScrollView, StyleSheet } from "react-native";
import { LineChart } from "react-native-chart-kit";
import { format } from "date-fns";
import { getDatabase, ref, onValue } from "firebase/database";
import { auth } from "@/firebase.config";

const screenWidth = Dimensions.get("window").width;

export default function WorkoutStatsScreen() {
  const db = getDatabase();
  const userId = auth.currentUser?.uid;
  const [exercises, setExercises] = useState<Record<string, any>>({});
  const [routineDays, setRoutineDays] = useState<Record<string, string[]>>({});
  const [routineName, setRoutineName] = useState<string>("");
  const [logs, setLogs] = useState<Record<string, Record<string, any[]>>>({});
  const [chartWidth, setChartWidth] = useState(screenWidth - 40);

  useEffect(() => {
    if (!userId) return;
    onValue(ref(db, `users/${userId}/exercises`), (snap) =>
      setExercises(snap.val() || {})
    );
    onValue(ref(db, `users/${userId}/activeRoutine`), (snap) => {
      const rid = snap.val();
      if (!rid) return;
      onValue(ref(db, `users/${userId}/routines/${rid}`), (r) => {
        const val = r.val() || {};
        setRoutineDays(val.days || {});
        setRoutineName(val.name || "");
      });
    });
    onValue(ref(db, `users/${userId}/logs`), (snap) =>
      setLogs(snap.val() || {})
    );
  }, [userId]);

  const dates = Object.keys(logs || {}).sort();

  const renderStatsFor = (exId: string) => {
    const ex = exercises[exId];
    if (!ex) return null;

    const maxReps: number[] = [];
    const maxWeight: number[] = [];
    const avgReps: number[] = [];
    const avgWeight: number[] = [];
    const labels: string[] = [];

    dates.forEach((date) => {
      const dayLog = logs[date]?.[exId] || [];
      if (dayLog.length === 0) return;

      const repsArr = ex.usesReps
        ? dayLog.map((l: any) => parseFloat(l.reps || "0"))
        : [];
      const weightArr = ex.usesWeight
        ? dayLog.map((l: any) => parseFloat(l.weight || "0"))
        : [];

      if (ex.usesReps && repsArr.length) {
        maxReps.push(Math.max(...repsArr));
        avgReps.push(repsArr.reduce((a, b) => a + b, 0) / repsArr.length);
      } else {
        maxReps.push(NaN);
        avgReps.push(NaN);
      }

      if (ex.usesWeight && weightArr.length) {
        maxWeight.push(Math.max(...weightArr));
        avgWeight.push(weightArr.reduce((a, b) => a + b, 0) / weightArr.length);
      } else {
        maxWeight.push(NaN);
        avgWeight.push(NaN);
      }

      labels.push(format(new Date(date), "MM/dd"));
    });

    const hasData =
      (ex.usesReps && maxReps.some((v) => !isNaN(v))) ||
      (ex.usesWeight && maxWeight.some((v) => !isNaN(v)));

    if (!hasData) {
      return (
        <View key={exId} style={styles.card}>
          <Text style={styles.exTitle}>{ex.name}</Text>
          <Text style={styles.noStats}>
            No stats available for this exercise.
          </Text>
        </View>
      );
    }

    return (
      <View key={exId} style={styles.card}>
        <Text style={styles.exTitle}>{ex.name}</Text>

        <Text style={styles.chartLabel}>Max per Day</Text>
        <LineChart
          data={{
            labels,
            datasets: [
              ex.usesWeight && {
                data: maxWeight,
                color: () => "#007BFF",
                strokeWidth: 2,
              },
              ex.usesReps && {
                data: maxReps,
                color: () => "#28A745",
                strokeWidth: 2,
              },
            ].filter(Boolean) as any,
          }}
          width={screenWidth - 70}
          height={220}
          chartConfig={{
            backgroundGradientFrom: "#fff",
            backgroundGradientTo: "#fff",
            color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            strokeWidth: 2,
            decimalPlaces: 0,
          }}
          bezier
          style={{ borderRadius: 8, marginBottom: 20 }}
        />
        <View style={{ flexDirection: "row", marginBottom: 20 }}>
          {ex.usesWeight && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginRight: 15,
              }}
            >
              <View
                style={{
                  width: 16,
                  height: 4,
                  backgroundColor: "#007BFF",
                  marginRight: 6,
                  borderRadius: 2,
                }}
              />
              <Text>Max Weight</Text>
            </View>
          )}
          {ex.usesReps && (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View
                style={{
                  width: 16,
                  height: 4,
                  backgroundColor: "#28A745",
                  marginRight: 6,
                  borderRadius: 2,
                }}
              />
              <Text>Max Reps</Text>
            </View>
          )}
        </View>

        <Text style={styles.chartLabel}>Average per Day</Text>
        <LineChart
          data={{
            labels,
            datasets: [
              ex.usesWeight && {
                data: avgWeight,
                color: () => "#FFA500",
                strokeWidth: 2,
              },
              ex.usesReps && {
                data: avgReps,
                color: () => "#20c997",
                strokeWidth: 2,
              },
            ].filter(Boolean) as any,
          }}
          width={screenWidth - 70}
          height={220}
          chartConfig={{
            backgroundGradientFrom: "#fff",
            backgroundGradientTo: "#fff",
            color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            strokeWidth: 2,
            decimalPlaces: 0,
          }}
          bezier
          style={{ borderRadius: 8, marginBottom: 20 }}
        />
        <View style={{ flexDirection: "row", marginBottom: 20 }}>
          {ex.usesWeight && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginRight: 15,
              }}
            >
              <View
                style={{
                  width: 16,
                  height: 4,
                  backgroundColor: "#FFA500",
                  marginRight: 6,
                  borderRadius: 2,
                }}
              />
              <Text>Avg Weight</Text>
            </View>
          )}
          {ex.usesReps && (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View
                style={{
                  width: 16,
                  height: 4,
                  backgroundColor: "#20c997",
                  marginRight: 6,
                  borderRadius: 2,
                }}
              />
              <Text>Avg Reps</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const uniqueExerciseIds = Array.from(
    new Set(Object.values(routineDays).flat())
  ).filter((exId) => !!exercises[exId]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Routine: {routineName || "None"}</Text>
      {uniqueExerciseIds.map((exId) => renderStatsFor(exId))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  header: {
    fontSize: 20,
    color: "#007BFF",
    fontWeight: "bold",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#f5f8ff",
    padding: 15,
    borderRadius: 8,
    marginBottom: 25,
  },
  exTitle: { fontSize: 18, fontWeight: "600", marginBottom: 10 },
  noStats: { fontStyle: "italic", color: "#888" },
  chartLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    color: "#444",
  },
});
