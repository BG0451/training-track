import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { format } from "date-fns";
import { getDatabase, ref, onValue, set } from "firebase/database";
import { auth } from "@/firebase.config";
import { Ionicons } from "@expo/vector-icons";

type LogEntry = { id: string; weight?: string; reps?: string };

export default function TodayScreen() {
  const db = getDatabase();
  const userId = auth.currentUser?.uid;
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [exercises, setExercises] = useState<Record<string, any>>({});
  const [routineDays, setRoutineDays] = useState<Record<string, string[]>>({});
  const [routineName, setRoutineName] = useState("");
  const [activeRoutineId, setActiveRoutineId] = useState<string | null>(null);
  const [inputs, setInputs] = useState<Record<string, LogEntry[]>>({});

  const [modalVisible, setModalVisible] = useState(false);
  const [modalExId, setModalExId] = useState<string | null>(null);
  const [modalIndex, setModalIndex] = useState<number | null>(null);
  const [modalWeight, setModalWeight] = useState("");
  const [modalReps, setModalReps] = useState("");

  const dateKey = format(selectedDate, "yyyy-MM-dd");
  const dayKey = format(selectedDate, "eee").toLowerCase().slice(0, 3);

  useEffect(() => {
    if (!userId) return;

    onValue(ref(db, `users/${userId}/exercises`), (snap) => {
      setExercises(snap.val() || {});
    });

    onValue(ref(db, `users/${userId}/activeRoutine`), (snap) => {
      const rid = snap.val();
      setActiveRoutineId(rid);
      if (rid) {
        onValue(ref(db, `users/${userId}/routines/${rid}`), (snap) => {
          const data = snap.val() || {};
          setRoutineDays(data.days || {});
          setRoutineName(data.name || "");
        });
      }
    });
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    onValue(ref(db, `users/${userId}/logs/${dateKey}`), (snap) => {
      setInputs(snap.val() || {});
    });
  }, [userId, dateKey]);

  const exercisesToday = activeRoutineId ? routineDays[dayKey] || [] : [];

  const openModal = (exId: string, idx: number | null = null) => {
    setModalExId(exId);
    setModalIndex(idx);
    const existing = inputs[exId]?.[idx!] || {};
    setModalWeight(existing.weight ?? "");
    setModalReps(existing.reps ?? "");
    setModalVisible(true);
  };

  const saveModal = () => {
    if (!modalExId) return;
    const ex = exercises[modalExId];
    const entry: LogEntry = {
      id:
        modalIndex != null && inputs[modalExId]?.[modalIndex]?.id
          ? inputs[modalExId]![modalIndex]!.id
          : Date.now().toString(),
      ...(ex.usesWeight ? { weight: modalWeight } : {}),
      ...(ex.usesReps ? { reps: modalReps } : {}),
    };
    setInputs((prev) => {
      const arr = [...(prev[modalExId] || [])];
      if (modalIndex != null) arr[modalIndex] = entry;
      else arr.push(entry);
      return { ...prev, [modalExId]: arr };
    });
    setModalVisible(false);
  };

  const deleteSet = (exId: string, idx: number) => {
    const arr = inputs[exId]?.filter((_, i) => i !== idx) || [];
    setInputs((prev) => ({ ...prev, [exId]: arr }));
  };

  const saveAll = async () => {
    if (!userId) return;
    try {
      await set(ref(db, `users/${userId}/logs/${dateKey}`), inputs);
      Alert.alert("Workout saved.");
    } catch {
      Alert.alert("Failed to save workout.");
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.dateBtn}
        onPress={() => setShowDatePicker(true)}
      >
        <Text style={styles.dateText}>
          {format(selectedDate, "EEE, MMM d, yyyy")}
        </Text>
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          onChange={(_, d) => {
            setShowDatePicker(false);
            if (d) setSelectedDate(d);
          }}
        />
      )}

      <Text style={styles.title}>Routine: {routineName || "None"}</Text>

      <ScrollView contentContainerStyle={{ paddingBottom: 80 }}>
        {exercisesToday.length === 0 && (
          <Text style={styles.empty}>No exercises today.</Text>
        )}

        {exercisesToday.map((exId) => {
          const ex = exercises[exId];
          const sets = inputs[exId] || [];
          if (!ex) return null;
          return (
            <View key={exId} style={styles.card}>
              <Text style={styles.exName}>{ex.name}</Text>
              {sets.map((s, idx) => (
                <View key={s.id} style={styles.setContainer}>
                  <View style={styles.row}>
                    <View style={styles.setInfo}>
                      <Text style={styles.setLabel}>Set {idx + 1}</Text>
                      {ex.usesWeight && (
                        <Text style={styles.cell}>Wt: {s.weight} kg</Text>
                      )}
                      {ex.usesReps && (
                        <Text style={styles.cell}>Reps: {s.reps}</Text>
                      )}
                    </View>
                    <View style={styles.iconGroup}>
                      <TouchableOpacity
                        onPress={() => openModal(exId, idx)}
                        style={styles.iconButton}
                      >
                        <Ionicons name="pencil" size={18} color="#007BFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => deleteSet(exId, idx)}
                        style={styles.iconButton}
                      >
                        <Ionicons name="trash" size={18} color="#d11a2a" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}

              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => openModal(exId)}
              >
                <Text style={styles.addBtnText}>+ Add Set</Text>
              </TouchableOpacity>
            </View>
          );
        })}

        <TouchableOpacity style={styles.saveBtn} onPress={saveAll}>
          <Text style={styles.saveBtnText}>Save Workout</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal */}
      <Modal transparent visible={modalVisible}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalInner}>
            <Text style={styles.modalTitle}>
              {modalIndex != null ? "Edit Set" : "Add Set"}
            </Text>
            {modalExId && exercises[modalExId]?.usesWeight && (
              <TextInput
                style={styles.modalInput}
                placeholder="Weight"
                keyboardType="numeric"
                value={modalWeight}
                onChangeText={setModalWeight}
              />
            )}
            {modalExId && exercises[modalExId]?.usesReps && (
              <TextInput
                style={styles.modalInput}
                placeholder="Reps"
                keyboardType="numeric"
                value={modalReps}
                onChangeText={setModalReps}
              />
            )}
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={saveModal}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 20, paddingTop: 40 },
  dateBtn: {
    alignSelf: "center",
    backgroundColor: "#e0e7ff",
    padding: 10,
    borderRadius: 6,
  },
  dateText: { fontSize: 16, color: "#007BFF", fontWeight: "600" },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    marginVertical: 15,
    color: "#007BFF",
  },
  empty: { fontStyle: "italic", color: "#888", marginBottom: 20 },
  card: {
    backgroundColor: "#f5f8ff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  exName: { fontSize: 18, fontWeight: "600", marginBottom: 8 },
  setContainer: {
    backgroundColor: "#f0f4fa",
    padding: 10,
    borderRadius: 6,
    marginBottom: 8,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  setInfo: {
    flexDirection: "column",
    gap: 4,
  },

  iconGroup: {
    flexDirection: "row",
    gap: 12,
  },

  iconButton: {
    padding: 4,
  },

  setLabel: {
    fontWeight: "bold",
    marginBottom: 2,
  },

  cell: {
    fontSize: 14,
    color: "#333",
  },
  addBtn: {
    marginTop: 8,
    alignSelf: "flex-start",
    backgroundColor: "#007BFF",
    padding: 8,
    borderRadius: 6,
  },
  addBtnText: { color: "#fff", fontWeight: "600" },
  saveBtn: {
    marginTop: 20,
    backgroundColor: "#28a745",
    padding: 14,
    borderRadius: 8,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalInner: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 15,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
  },
  modalBtns: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  modalCancel: {
    flex: 1,
    padding: 12,
    marginRight: 8,
    backgroundColor: "#ccc",
    borderRadius: 6,
  },
  modalCancelText: { textAlign: "center", color: "#333", fontWeight: "600" },
  modalSave: {
    flex: 1,
    padding: 12,
    marginLeft: 8,
    backgroundColor: "#007BFF",
    borderRadius: 6,
  },
  modalSaveText: { color: "#fff", fontWeight: "600", textAlign: "center" },
});
