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
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useBudgets } from "../../hooks/useBudgets";
import { useCategories } from "../../hooks/useCategories";
import ScreenWrapper from "../../components/layout/ScreenWrapper";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const getCategoryIcon = (categoryName) => {
  const name = categoryName.toLowerCase();

  // Food & Dining
  if (
    name.includes("food") ||
    name.includes("dining") ||
    name.includes("restaurant") ||
    name.includes("meal") ||
    name.includes("snack") ||
    name.includes("grocery") ||
    name.includes("groceries")
  ) {
    return { name: "food", color: "#FF6B6B" };
  }

  // Transportation
  if (
    name.includes("transport") ||
    name.includes("travel") ||
    name.includes("fuel") ||
    name.includes("gas") ||
    name.includes("taxi") ||
    name.includes("bus") ||
    name.includes("train") ||
    name.includes("uber") ||
    name.includes("car") ||
    name.includes("bike")
  ) {
    return { name: "car", color: "#4ECDC4" };
  }

  // Shopping
  if (
    name.includes("shop") ||
    name.includes("clothing") ||
    name.includes("clothes") ||
    name.includes("fashion") ||
    name.includes("mall") ||
    name.includes("retail")
  ) {
    return { name: "shopping", color: "#45B7D1" };
  }

  // Entertainment
  if (
    name.includes("entertainment") ||
    name.includes("movie") ||
    name.includes("cinema") ||
    name.includes("game") ||
    name.includes("music") ||
    name.includes("party") ||
    name.includes("fun")
  ) {
    return { name: "movie", color: "#96CEB4" };
  }

  // Health & Medical
  if (
    name.includes("health") ||
    name.includes("medical") ||
    name.includes("doctor") ||
    name.includes("medicine") ||
    name.includes("hospital") ||
    name.includes("pharmacy")
  ) {
    return { name: "medical-bag", color: "#FFEAA7" };
  }

  // Home & Utilities
  if (
    name.includes("home") ||
    name.includes("utilities") ||
    name.includes("electricity") ||
    name.includes("water") ||
    name.includes("rent") ||
    name.includes("maintenance") ||
    name.includes("repair")
  ) {
    return { name: "home", color: "#DDA0DD" };
  }

  // Education
  if (
    name.includes("education") ||
    name.includes("school") ||
    name.includes("study") ||
    name.includes("course") ||
    name.includes("book") ||
    name.includes("learning")
  ) {
    return { name: "school", color: "#74B9FF" };
  }

  // Bills & Utilities
  if (
    name.includes("bill") ||
    name.includes("utility") ||
    name.includes("phone") ||
    name.includes("internet") ||
    name.includes("subscription")
  ) {
    return { name: "receipt", color: "#FDCB6E" };
  }

  // Gift & Donations
  if (
    name.includes("gift") ||
    name.includes("donation") ||
    name.includes("charity") ||
    name.includes("present")
  ) {
    return { name: "gift", color: "#FD79A8" };
  }

  // Fitness & Sports
  if (
    name.includes("fitness") ||
    name.includes("gym") ||
    name.includes("sport") ||
    name.includes("exercise") ||
    name.includes("workout")
  ) {
    return { name: "dumbbell", color: "#00B894" };
  }

  // Beauty & Personal Care
  if (
    name.includes("beauty") ||
    name.includes("cosmetic") ||
    name.includes("salon") ||
    name.includes("spa") ||
    name.includes("personal")
  ) {
    return { name: "face-woman", color: "#E17055" };
  }

  // Emergency & Unexpected
  if (
    name.includes("emergency") ||
    name.includes("unexpected") ||
    name.includes("urgent") ||
    name.includes("misc") ||
    name.includes("other")
  ) {
    return { name: "alert-circle", color: "#FF7675" };
  }

  // Default icon for any other expense
  return { name: "cash", color: "#636e72" };
};

const AddCategoryBudgetScreen = ({ route, navigation }) => {
  const { remainingAmount } = route.params;
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState(null);
  const [loading, setLoading] = useState(false);

  const { addCategoryBudget, categoryBudgets } = useBudgets();
  const { categories } = useCategories();

  // Filter out categories that already have a budget set for the current month
  // Only show expense categories (exclude income categories)
  const availableCategories = useMemo(() => {
    const budgetedCategoryIds = categoryBudgets.map((b) => b.category_id);
    return categories.filter(
      (c) => !budgetedCategoryIds.includes(c.id) && c.type === "expense" // Only show expense categories
    );
  }, [categories, categoryBudgets]);

  const handleAddBudget = async () => {
    const budgetAmount = parseFloat(amount);
    if (!amount || isNaN(budgetAmount) || budgetAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }
    if (!categoryId) {
      Alert.alert(
        "Category Required",
        "Please select a category to allocate funds to."
      );
      return;
    }
    if (budgetAmount > remainingAmount) {
      Alert.alert(
        "Amount Exceeds Limit",
        `You only have ${formatCurrency(
          remainingAmount
        )} remaining to allocate.`
      );
      return;
    }

    setLoading(true);
    const budgetData = {
      amount: budgetAmount,
      category_id: categoryId,
    };
    const result = await addCategoryBudget(budgetData);
    setLoading(false);

    if (result) {
      navigation.goBack();
    } else {
      Alert.alert("Error", "Could not save category budget. Please try again.");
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
          <Text style={styles.headerTitle}>Allocate Budget</Text>
          <View style={{ width: 28 }} />
        </View>
        <ScrollView contentContainerStyle={styles.formContainer}>
          <View style={styles.remainingContainer}>
            <Text style={styles.remainingLabel}>
              Amount Remaining to Allocate
            </Text>
            <Text style={styles.remainingValue}>
              {formatCurrency(remainingAmount)}
            </Text>
          </View>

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
            {availableCategories.map((cat) => {
              const iconConfig = getCategoryIcon(cat.name);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    categoryId === cat.id && styles.activeCategoryChip,
                  ]}
                  onPress={() => setCategoryId(cat.id)}
                >
                  <View
                    style={[
                      styles.categoryIcon,
                      { backgroundColor: iconConfig.color },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={iconConfig.name}
                      size={20}
                      color="#fff"
                    />
                  </View>
                  <Text
                    style={[
                      styles.categoryText,
                      categoryId === cat.id && styles.activeCategoryText,
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {availableCategories.length === 0 && (
            <Text style={styles.noCategoriesText}>
              All categories have been allocated a budget.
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
              <Text style={styles.saveButtonText}>Save Allocation</Text>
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
  formContainer: { paddingHorizontal: 20, paddingBottom: 100 },
  remainingContainer: {
    alignItems: "center",
    backgroundColor: "rgba(46, 204, 113, 0.1)",
    padding: 15,
    borderRadius: 15,
    marginBottom: 20,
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
  label: { color: "#ccc", fontSize: 16, marginBottom: 10, marginTop: 30 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap" },
  categoryChip: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    margin: 5,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  activeCategoryChip: {
    backgroundColor: "#00AFFF",
    borderColor: "#fff",
  },
  categoryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  categoryText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  activeCategoryText: {
    fontWeight: "bold",
  },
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

export default AddCategoryBudgetScreen;
