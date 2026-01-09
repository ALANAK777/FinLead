import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useAuth } from "../../contexts/AuthContext";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { supabase } from "../../config/supabase";

const CreateProfileScreen = () => {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, refreshUserProfile } = useAuth();

  const handleCreateProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert("Name Required", "Please enter your full name.");
      return;
    }
    if (!phone.trim() || phone.length !== 10) {
      Alert.alert("Phone Required", "Please enter a valid 10-digit phone number.");
      return;
    }
    setLoading(true);

    const fullPhoneNumber = `+91${phone}`;

    // Update the profile with both name and phone
    const { error } = await supabase
      .from("profiles")
      .update({ 
        full_name: fullName,
        phone: fullPhoneNumber 
      })
      .eq("id", user.id);

    if (error) {
      Alert.alert("Profile Update Error", error.message);
      setLoading(false);
    } else {
      // Refresh the user profile in the app to get the new data
      if (refreshUserProfile) {
        await refreshUserProfile();
      }
    }
    // The app will automatically navigate to the dashboard once the profile is updated.
  };

  return (
    <LinearGradient colors={["#004e92", "#000428"]} style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.kav}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Complete Your Profile</Text>
          <Text style={styles.subtitle}>We need a few details to get you started</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Feather name="user" size={20} color="#ccc" style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder="Your Full Name"
              placeholderTextColor="#ccc"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.countryCode}>🇮🇳 +91</Text>
            <TextInput
              style={styles.input}
              placeholder="98765 43210"
              placeholderTextColor="#ccc"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={10}
            />
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={handleCreateProfile}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Let's Go!</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  kav: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  header: { alignItems: "center", marginBottom: 50 },
  title: { fontSize: 36, fontWeight: "bold", color: "#fff", marginBottom: 10 },
  subtitle: { fontSize: 18, color: "#eee", textAlign: "center" },
  form: { width: "100%" },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 15,
    marginBottom: 20,
    paddingHorizontal: 15,
  },
  icon: { marginRight: 10 },
  countryCode: {
    color: "#fff",
    fontSize: 16,
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: "rgba(255, 255, 255, 0.2)",
    marginRight: 10,
  },
  input: { flex: 1, height: 55, color: "#fff", fontSize: 16 },
  button: {
    backgroundColor: "#00AFFF",
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: "center",
    marginTop: 20,
  },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});

export default CreateProfileScreen;
