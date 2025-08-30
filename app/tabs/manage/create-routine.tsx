import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from "react-native";
import {
  getDatabase,
  ref,
  push,
  set,
  onValue,
  remove,
  update,
} from "firebase/database";
import { auth } from "../../../firebase.config";
import { router } from "expo-router";

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export default function CreateRoutineScreen() {
  const db = getDatabase();
  const userId = auth.currentUser?.uid;

  const [routineName, setRoutineName] = useState("");
  const [routineDays, setRoutineDays] = useState<Record<string, string[]>>(
    DAYS.reduce((acc, day) => ({ ...acc, [day]: [] }), {})
  );
  const [exercises, setExercises] = useState({});
  const [routines, setRoutines] = useState({});
  const [activeRoutine, setActiveRoutine] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    const exercisesRef = ref(db, `users/${userId}/exercises`);
    const routinesRef = ref(db, `users/${userId}/routines`);
    const activeRef = ref(db, `users/${userId}/activeRoutine`);

    onValue(exercisesRef, (snap) => setExercises(snap.val() || {}));
    onValue(routinesRef, (snap) => setRoutines(snap.val() || {}));
    onValue(activeRef, (snap) => setActiveRoutine(snap.val() || ""));
  }, [userId]);

  const toggleExerciseForDay = (day: string, exerciseId: string) => {
    setRoutineDays((prev) => {
      const current = prev[day] || [];
      const updated = current.includes(exerciseId)
        ? current.filter((id) => id !== exerciseId)
        : [...current, exerciseId];
      return { ...prev, [day]: updated };
    });
  };

  const saveRoutine = async () => {
    if (!routineName.trim()) {
      Alert.alert("Routine name is required.");
      return;
    }

    const data = { name: routineName.trim(), days: routineDays };

    try {
      const routinesRef = ref(db, `users/${userId}/routines`);
      if (editingId) {
        await update(ref(db, `users/${userId}/routines/${editingId}`), data);
        setEditingId(null);
      } else {
        const newRef = push(routinesRef);
        await set(newRef, data);
      }

      setRoutineName("");
      setRoutineDays(DAYS.reduce((acc, d) => ({ ...acc, [d]: [] }), {}));
    } catch (err) {
      console.error("Failed to save routine:", err);
    }
  };

  const editRoutine = (id: string, data: any) => {
    setRoutineName(data.name);
    setRoutineDays(data.days);
    setEditingId(id);
  };

  const deleteRoutine = async (id: string) => {
    Alert.alert("Delete Routine", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await remove(ref(db, `users/${userId}/routines/${id}`));
            if (id === activeRoutine) {
              await remove(ref(db, `users/${userId}/activeRoutine`));
              setActiveRoutine("");
            }
          } catch (err) {
            console.error("Failed to delete routine:", err);
          }
        },
      },
    ]);
  };

  const activateRoutine = async (id: string) => {
    await set(ref(db, `users/${userId}/activeRoutine`), id);
    setActiveRoutine(id);
  };

  const cancelEdit = () => {
    setRoutineName("");
    setRoutineDays(DAYS.reduce((acc, d) => ({ ...acc, [d]: [] }), {}));
    setEditingId(null);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{editingId ? "Edit" : "Create"} Routine</Text>

      <TextInput
        style={styles.input}
        placeholder="Routine Name"
        value={routineName}
        onChangeText={setRoutineName}
      />

      {DAYS.map((day) => (
        <View key={day} style={styles.daySection}>
          <Text style={styles.dayTitle}>{day.toUpperCase()}</Text>
          {Object.entries(exercises).length === 0 ? (
            <Text style={styles.emptyText}>No exercises available.</Text>
          ) : (
            Object.entries(exercises).map(([id, ex]: any) => (
              <TouchableOpacity
                key={id}
                onPress={() => toggleExerciseForDay(day, id)}
              >
                <Text
                  style={[
                    styles.exerciseItem,
                    routineDays[day]?.includes(id) && styles.selected,
                  ]}
                >
                  {ex.name}{" "}
                  {ex.description ? (
                    <Text style={styles.subtext}>— {ex.description}</Text>
                  ) : null}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      ))}

      <TouchableOpacity style={styles.button} onPress={saveRoutine}>
        <Text style={styles.buttonText}>
          {editingId ? "Update" : "Save"} Routine
        </Text>
      </TouchableOpacity>

      {editingId && (
        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          onPress={cancelEdit}
        >
          <Text style={[styles.buttonText, styles.cancelText]}>
            Cancel Edit
          </Text>
        </TouchableOpacity>
      )}

      <Text style={styles.subtitle}>Your Routines</Text>
      {Object.entries(routines).map(([id, routine]: any) => (
        <View key={id} style={styles.routineCard}>
          <Text style={styles.routineTitle}>{routine.name}</Text>
          <View style={styles.cardButtons}>
            <TouchableOpacity onPress={() => editRoutine(id, routine)}>
              <Text style={styles.edit}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteRoutine(id)}>
              <Text style={styles.delete}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => activateRoutine(id)}>
              <Text
                style={[
                  styles.activate,
                  activeRoutine === id && styles.activeText,
                ]}
              >
                {activeRoutine === id ? "Active" : "Activate"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#007BFF",
    marginBottom: 15,
  },
  input: {
    borderColor: "#ccc",
    borderWidth: 1,
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  daySection: {
    marginBottom: 15,
  },
  dayTitle: {
    fontWeight: "bold",
    color: "#007BFF",
    marginBottom: 6,
  },
  exerciseItem: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#f0f4ff",
    marginBottom: 5,
  },
  selected: {
    backgroundColor: "#cce0ff",
  },
  subtext: {
    fontStyle: "italic",
    color: "#555",
  },
  button: {
    backgroundColor: "#007BFF",
    padding: 14,
    borderRadius: 8,
    marginBottom: 15,
  },
  buttonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
  },
  cancelButton: {
    backgroundColor: "#ddd",
  },
  cancelText: {
    color: "#333",
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginVertical: 10,
  },
  routineCard: {
    backgroundColor: "#f8f9ff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  routineTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
  },
  cardButtons: {
    flexDirection: "row",
    gap: 20,
  },
  edit: {
    color: "#007BFF",
    fontWeight: "bold",
  },
  delete: {
    color: "red",
    fontWeight: "bold",
  },
  activate: {
    color: "green",
    fontWeight: "bold",
  },
  activeText: {
    textDecorationLine: "underline",
  },
  emptyText: {
    fontStyle: "italic",
    color: "#888",
    marginBottom: 10,
  },
  backButton: {
    marginTop: 30,
    alignSelf: "center",
  },
  backText: {
    color: "#007BFF",
    fontWeight: "bold",
  },
});
