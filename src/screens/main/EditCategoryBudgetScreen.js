import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useBudgets } from "../../hooks/useBudgets";
import ScreenWrapper from "../../components/layout/ScreenWrapper";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const EditCategoryBudgetScreen = ({ route, navigation }) => {
  const { budget, remainingAmount } = route.params;
  const [amount, setAmount] = useState(budget.amount.toString());
  const [loading, setLoading] = useState(false);
  const { updateCategoryBudget } = useBudgets();

  // The total available amount is the unallocated amount PLUS the amount of the current budget being edited.
  const totalAvailable = remainingAmount + Number(budget.amount);

  const handleUpdateBudget = async () => {
    const budgetAmount = parseFloat(amount);
    if (!amount || isNaN(budgetAmount) || budgetAmount < 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }
    if (budgetAmount > totalAvailable) {
      Alert.alert(
        "Amount Exceeds Limit",
        `You only have a total of ${formatCurrency(
          totalAvailable
        )} available to allocate for this category.`
      );
      return;
    }

    setLoading(true);
    const result = await updateCategoryBudget(budget.id, {
      amount: budgetAmount,
    });
    setLoading(false);

    if (result) {
      navigation.goBack();
    } else {
      Alert.alert("Error", "Could not update the budget. Please try again.");
    }
  };

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Feather name="x" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Allocation</Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={styles.formContainer}>
          <View style={styles.remainingContainer}>
            <Text style={styles.remainingLabel}>
              Total Amount Available for this Category
            </Text>
            <Text style={styles.remainingValue}>
              {formatCurrency(totalAvailable)}
            </Text>
          </View>

          <Text style={styles.label}>
            Budget for {budget.categories?.name}
          </Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0.00"
            placeholderTextColor="#778"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />
        </View>
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleUpdateBudget}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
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
  formContainer: { padding: 20, flex: 1, justifyContent: "center" },
  remainingContainer: {
    alignItems: "center",
    backgroundColor: "rgba(46, 204, 113, 0.1)",
    padding: 15,
    borderRadius: 15,
    marginBottom: 30,
  },
  remainingLabel: { color: "#ccc", fontSize: 14 },
  remainingValue: {
    color: "#2ECC71",
    fontSize: 28,
    fontWeight: "bold",
    marginTop: 5,
  },
  amountInput: {
    backgroundColor: "rgba(255,255,255,0.1)",
    color: "#fff",
    padding: 15,
    borderRadius: 10,
    fontSize: 24,
    textAlign: "center",
    fontWeight: "bold",
  },
  label: { color: "#ccc", fontSize: 16, marginBottom: 10, textAlign: "center" },
  footer: {
    padding: 20,
    borderTopColor: "rgba(255,255,255,0.1)",
    borderTopWidth: 1,
  },
  saveButton: {
    backgroundColor: "#007BFF",
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
  },
  saveButtonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});

export default EditCategoryBudgetScreen;
