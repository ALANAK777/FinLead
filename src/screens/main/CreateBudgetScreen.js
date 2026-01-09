import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useBudgets } from "../../hooks/useBudgets";
import { useCategories } from "../../hooks/useCategories";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import moment from "moment";

const CreateBudgetScreen = ({ navigation }) => {
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState(null);
  const [loading, setLoading] = useState(false);

  const { addBudget, budgets } = useBudgets();
  const { categories } = useCategories();

  const availableCategories = useMemo(() => {
    const budgetedCategoryIds = budgets.map((b) => b.category_id);
    return categories.filter((c) => !budgetedCategoryIds.includes(c.id));
  }, [categories, budgets]);

  const handleAddBudget = async () => {
    if (!amount || !categoryId) {
      Alert.alert(
        "Missing Information",
        "Please enter an amount and select a category."
      );
      return;
    }
    setLoading(true);
    const budgetData = {
      amount: parseFloat(amount),
      category_id: categoryId,
      start_date: moment().startOf("month").toISOString(),
      end_date: moment().endOf("month").toISOString(),
    };
    const result = await addBudget(budgetData);
    setLoading(false);

    if (result) {
      navigation.goBack();
    } else {
      Alert.alert("Error", "Could not create budget. Please try again.");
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
          <Text style={styles.headerTitle}>Create Budget</Text>
          <View style={{ width: 28 }} />
        </View>
        <ScrollView contentContainerStyle={styles.formContainer}>
          <Text style={styles.label}>Amount</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0.00"
            placeholderTextColor="#778"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />

          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryGrid}>
            {availableCategories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  categoryId === cat.id && styles.activeCategoryChip,
                ]}
                onPress={() => setCategoryId(cat.id)}
              >
                <Text style={styles.categoryText}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {availableCategories.length === 0 && (
            <Text style={styles.noCategoriesText}>
              All categories have a budget. Create a new category first!
            </Text>
          )}
        </ScrollView>
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleAddBudget}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Save Budget</Text>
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
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    marginTop: Platform.OS === "android" ? 20 : 0,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  formContainer: { paddingHorizontal: 20, paddingBottom: 100 },
  amountInput: {
    backgroundColor: "rgba(255,255,255,0.1)",
    color: "#fff",
    padding: 15,
    borderRadius: 10,
    fontSize: 24,
    textAlign: "center",
    fontWeight: "bold",
  },
  label: { color: "#ccc", fontSize: 16, marginBottom: 10, marginTop: 30 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap" },
  categoryChip: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    margin: 5,
  },
  activeCategoryChip: { backgroundColor: "#00AFFF" },
  categoryText: { color: "#fff" },
  noCategoriesText: { color: "#8899A6", textAlign: "center", marginTop: 20 },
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

export default CreateBudgetScreen;
