import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { useGoals } from "../../hooks/useGoals";
import GoalDatePicker from "../../components/common/GoalDatePicker";

const CreateGoalScreen = ({ navigation }) => {
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [loading, setLoading] = useState(false);
  const { addGoal } = useGoals();

  const handleAddGoal = async () => {
    if (!title || !targetAmount) {
      Alert.alert(
        "Missing Information",
        "Please enter a title and target amount."
      );
      return;
    }
    if (isNaN(parseFloat(targetAmount)) || parseFloat(targetAmount) <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid target amount.");
      return;
    }

    setLoading(true);
    const goalData = {
      title,
      target_amount: parseFloat(targetAmount),
      current_amount: 0,
      target_date: targetDate || null,
    };
    const result = await addGoal(goalData);
    setLoading(false);

    if (result) {
      navigation.goBack();
    } else {
      Alert.alert("Error", "Could not create goal. Please try again.");
    }
  };

  return (
    <LinearGradient colors={["#071B26", "#09203F"]} style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Feather name="x" size={28} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Create New Goal</Text>
            <View style={{ width: 28 }} />
          </View>
          <ScrollView contentContainerStyle={styles.formContainer}>
            <Text style={styles.label}>Goal Title</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., New Laptop"
              placeholderTextColor="#778"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>How much do you want to save?</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 50000"
              placeholderTextColor="#778"
              keyboardType="numeric"
              value={targetAmount}
              onChangeText={setTargetAmount}
            />

            <Text style={styles.label}>Target Date</Text>
            <GoalDatePicker
              value={targetDate}
              onDateChange={setTargetDate}
              placeholder="Choose when you want to achieve this goal"
              style={styles.datePickerContainer}
            />
          </ScrollView>
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleAddGoal}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveButtonText}>Save Goal</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  formContainer: { paddingHorizontal: 20, paddingBottom: 100 },
  label: { color: "#ccc", fontSize: 16, marginBottom: 10, marginTop: 30 },
  input: {
    backgroundColor: "rgba(255,255,255,0.1)",
    color: "#fff",
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
  },
  datePickerContainer: {
    marginTop: 5,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    borderTopColor: "rgba(255,255,255,0.1)",
    borderTopWidth: 1,
    backgroundColor: "#09203F",
  },
  saveButton: {
    backgroundColor: "#007BFF",
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
  },
  saveButtonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});

export default CreateGoalScreen;
