import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import {
  ref,
  push,
  set,
  onValue,
  remove,
  update,
  get,
} from "firebase/database";
import { db, auth } from "@/firebase.config";
import { router } from "expo-router";

export default function CreateExerciseScreen() {
  const userId = auth.currentUser?.uid;

  const [exercise, setExercise] = useState({
    name: "",
    usesWeight: false,
    usesReps: false,
    description: "",
  });
  const [exercises, setExercises] = useState({});
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    const exercisesRef = ref(db, `users/${userId}/exercises`);
    onValue(exercisesRef, (snapshot) => {
      const data = snapshot.val() || {};
      setExercises(data);
    });
  }, [userId]);

  const saveExercise = async () => {
    if (!exercise.name.trim()) {
      Alert.alert("Please enter a name for the exercise.");
      return;
    }

    try {
      const exercisesRef = ref(db, `users/${userId}/exercises`);
      if (editingId) {
        await update(
          ref(db, `users/${userId}/exercises/${editingId}`),
          exercise
        );
        setEditingId(null);
      } else {
        const newRef = push(exercisesRef);
        await set(newRef, exercise);
      }

      setExercise({
        name: "",
        usesWeight: false,
        usesReps: false,
        description: "",
      });
    } catch (error) {
      console.error("Error saving exercise:", error);
    }
  };

  const startEdit = (id: string, data: any) => {
    setExercise(data);
    setEditingId(id);
  };

  const deleteExercise = async (id: string) => {
    Alert.alert(
      "Delete Exercise",
      "Are you sure you want to delete this exercise?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await remove(ref(db, `users/${userId}/exercises/${id}`));

              const logsRef = ref(db, `users/${userId}/logs`);
              const logsSnapshot = await get(logsRef);
              if (logsSnapshot.exists()) {
                const logsByDate = logsSnapshot.val();
                for (const date in logsByDate) {
                  if (logsByDate[date][id]) {
                    await remove(ref(db, `users/${userId}/logs/${date}/${id}`));
                  }
                }
              }

              const routinesRef = ref(db, `users/${userId}/routines`);
              const routinesSnapshot = await get(routinesRef);
              if (routinesSnapshot.exists()) {
                const routines = routinesSnapshot.val();
                for (const routineId in routines) {
                  const routine = routines[routineId];
                  if (!routine.days) continue;
                  for (const day in routine.days) {
                    const exercisesOnDay = routine.days[day];
                    for (const key in exercisesOnDay) {
                      const exerciseValue = exercisesOnDay[key];
                      if (exerciseValue === id) {
                        await remove(
                          ref(
                            db,
                            `users/${userId}/routines/${routineId}/days/${day}/${key}`
                          )
                        );
                      }
                    }
                  }
                }
              }
            } catch (error) {
              console.error("Error deleting exercise and related data:", error);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>
        {editingId ? "Edit Exercise" : "Create Exercise"}
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Exercise Name"
        value={exercise.name}
        onChangeText={(text) => setExercise({ ...exercise, name: text })}
      />

      <TextInput
        style={styles.input}
        placeholder="Description (optional)"
        multiline
        numberOfLines={3}
        value={exercise.description}
        onChangeText={(text) => setExercise({ ...exercise, description: text })}
      />

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Track Weight</Text>
        <Switch
          value={exercise.usesWeight}
          onValueChange={(val) => setExercise({ ...exercise, usesWeight: val })}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Track Reps</Text>
        <Switch
          value={exercise.usesReps}
          onValueChange={(val) => setExercise({ ...exercise, usesReps: val })}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={saveExercise}>
        <Text style={styles.buttonText}>
          {editingId ? "Update" : "Save"} Exercise
        </Text>
      </TouchableOpacity>

      {editingId && (
        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          onPress={() => {
            setExercise({
              name: "",
              usesWeight: false,
              usesReps: false,
              description: "",
            });
            setEditingId(null);
          }}
        >
          <Text style={[styles.buttonText, styles.cancelText]}>
            Cancel Edit
          </Text>
        </TouchableOpacity>
      )}

      <Text style={styles.subtitle}>Your Exercises</Text>
      {Object.entries(exercises).length === 0 ? (
        <Text style={styles.emptyText}>No exercises yet.</Text>
      ) : (
        Object.entries(exercises).map(([id, ex]: any) => (
          <View key={id} style={styles.exerciseCard}>
            <Text style={styles.exerciseText}>{ex.name}</Text>
            <Text style={styles.descriptionText}>{ex.description}</Text>
            <Text style={styles.tags}>
              {ex.usesWeight && "• Weight "} {ex.usesReps && "• Reps"}
            </Text>
            <View style={styles.cardButtons}>
              <TouchableOpacity onPress={() => startEdit(id, ex)}>
                <Text style={styles.edit}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteExercise(id)}>
                <Text style={styles.delete}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 60,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 24,
    color: "#007BFF",
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  input: {
    borderColor: "#ccc",
    borderWidth: 1,
    padding: 14,
    borderRadius: 8,
    marginBottom: 15,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  toggleLabel: {
    fontSize: 16,
    color: "#333",
  },
  button: {
    backgroundColor: "#007BFF",
    padding: 14,
    borderRadius: 8,
    marginBottom: 10,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
    fontSize: 16,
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
    marginTop: 30,
    marginBottom: 10,
  },
  exerciseCard: {
    backgroundColor: "#f0f4ff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  exerciseText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  descriptionText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },
  tags: {
    fontSize: 12,
    color: "#007BFF",
  },
  cardButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 6,
  },
  edit: {
    color: "#007BFF",
    fontWeight: "bold",
    marginRight: 15,
  },
  delete: {
    color: "red",
    fontWeight: "bold",
  },
  emptyText: {
    color: "#888",
    fontStyle: "italic",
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
