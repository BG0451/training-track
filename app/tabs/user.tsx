import { StyleSheet, TouchableOpacity, Alert } from "react-native";
import { useEffect } from "react";
import { Text, View } from "@/components/Themed";
import { auth } from "@/firebase.config";
import {
  onAuthStateChanged,
  signOut,
  sendPasswordResetEmail,
} from "firebase/auth";
import { useRouter } from "expo-router";

export default function TabFourScreen() {
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log("[Auth] User changed:", user);
      if (!user) {
        console.log("No user, navigating to /");
        router.replace("/");
      }
    });

    return unsubscribe;
  }, []);

  const handleSignOut = async () => {
    try {
      console.log("Signing out...");
      await signOut(auth);
    } catch (error) {
      console.error("Sign-out failed:", error);
    }
  };

  const handleResetPassword = async () => {
    if (!auth.currentUser?.email) {
      Alert.alert("Error", "No user email found.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, auth.currentUser.email);
      Alert.alert(
        "Password Reset",
        `A password reset email was sent to ${auth.currentUser.email}`
      );
    } catch (error: any) {
      console.error("Password reset failed:", error);
      Alert.alert("Error", error.message || "Failed to send reset email.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sign Out</Text>
      <Text style={styles.subtitle}>Are you sure you want to sign out?</Text>
      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Text style={styles.buttonText}>Sign Out</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.signOutButton,
          { backgroundColor: "#FF9500", marginTop: 20 },
        ]}
        onPress={handleResetPassword}
      >
        <Text style={styles.buttonText}>Reset Password</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    color: "#007BFF",
    fontWeight: "bold",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#333",
    marginBottom: 25,
    textAlign: "center",
  },
  signOutButton: {
    backgroundColor: "#007BFF",
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
