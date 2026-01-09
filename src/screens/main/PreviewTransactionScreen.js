import React, { useState, useEffect } from "react";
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
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useTransactions } from "../../hooks/useTransactions";
import { useBudgets } from "../../hooks/useBudgets";
import { useCategories } from "../../hooks/useCategories";
import { useProfile } from "../../contexts/ProfileContext";
import moment from "moment";

// Function to get appropriate icon for category
const getCategoryIcon = (categoryName) => {
  const name = categoryName.toLowerCase();

  // Food & Dining
  if (
    name.includes("food") ||
    name.includes("restaurant") ||
    name.includes("dining") ||
    name.includes("lunch") ||
    name.includes("breakfast") ||
    name.includes("dinner") ||
    name.includes("snack") ||
    name.includes("coffee") ||
    name.includes("cafe")
  ) {
    return { name: "food", library: "MaterialCommunityIcons" };
  }

  // Transportation
  if (
    name.includes("transport") ||
    name.includes("fuel") ||
    name.includes("gas") ||
    name.includes("car") ||
    name.includes("taxi") ||
    name.includes("uber") ||
    name.includes("bus") ||
    name.includes("train") ||
    name.includes("travel")
  ) {
    return { name: "car", library: "MaterialCommunityIcons" };
  }

  // Shopping
  if (
    name.includes("shopping") ||
    name.includes("clothes") ||
    name.includes("clothing") ||
    name.includes("grocery") ||
    name.includes("groceries") ||
    name.includes("market")
  ) {
    return { name: "shopping", library: "MaterialCommunityIcons" };
  }

  // Entertainment
  if (
    name.includes("entertainment") ||
    name.includes("movie") ||
    name.includes("game") ||
    name.includes("fun") ||
    name.includes("party") ||
    name.includes("music") ||
    name.includes("concert") ||
    name.includes("netflix") ||
    name.includes("streaming")
  ) {
    return { name: "gamepad-variant", library: "MaterialCommunityIcons" };
  }

  // Health & Medical
  if (
    name.includes("health") ||
    name.includes("medical") ||
    name.includes("doctor") ||
    name.includes("hospital") ||
    name.includes("medicine") ||
    name.includes("pharmacy")
  ) {
    return { name: "medical-bag", library: "MaterialCommunityIcons" };
  }

  // Home & Utilities
  if (
    name.includes("home") ||
    name.includes("rent") ||
    name.includes("utility") ||
    name.includes("utilities") ||
    name.includes("electricity") ||
    name.includes("water") ||
    name.includes("internet") ||
    name.includes("phone") ||
    name.includes("maintenance")
  ) {
    return { name: "home", library: "MaterialCommunityIcons" };
  }

  // Education
  if (
    name.includes("education") ||
    name.includes("school") ||
    name.includes("course") ||
    name.includes("book") ||
    name.includes("study") ||
    name.includes("fee") ||
    name.includes("tuition") ||
    name.includes("learning")
  ) {
    return { name: "school", library: "MaterialCommunityIcons" };
  }

  // Salary & Income
  if (
    name.includes("salary") ||
    name.includes("income") ||
    name.includes("wages") ||
    name.includes("bonus") ||
    name.includes("freelance") ||
    name.includes("job")
  ) {
    return { name: "cash-multiple", library: "MaterialCommunityIcons" };
  }

  // Investment & Business
  if (
    name.includes("investment") ||
    name.includes("stock") ||
    name.includes("business") ||
    name.includes("dividend") ||
    name.includes("profit") ||
    name.includes("trading")
  ) {
    return { name: "trending-up", library: "MaterialCommunityIcons" };
  }

  // Bills & Payments
  if (
    name.includes("bill") ||
    name.includes("payment") ||
    name.includes("subscription") ||
    name.includes("insurance") ||
    name.includes("loan") ||
    name.includes("emi")
  ) {
    return { name: "receipt", library: "MaterialCommunityIcons" };
  }

  // Gift & Charity
  if (
    name.includes("gift") ||
    name.includes("charity") ||
    name.includes("donation") ||
    name.includes("tip") ||
    name.includes("present")
  ) {
    return { name: "gift", library: "MaterialCommunityIcons" };
  }

  // Fitness & Sports
  if (
    name.includes("fitness") ||
    name.includes("gym") ||
    name.includes("sport") ||
    name.includes("exercise") ||
    name.includes("workout")
  ) {
    return { name: "dumbbell", library: "MaterialCommunityIcons" };
  }

  // Beauty & Personal Care
  if (
    name.includes("beauty") ||
    name.includes("cosmetic") ||
    name.includes("skincare") ||
    name.includes("haircut") ||
    name.includes("salon") ||
    name.includes("personal")
  ) {
    return { name: "face-woman", library: "MaterialCommunityIcons" };
  }

  // Emergency & Unexpected
  if (
    name.includes("emergency") ||
    name.includes("unexpected") ||
    name.includes("urgent") ||
    name.includes("accident")
  ) {
    return { name: "alert", library: "MaterialCommunityIcons" };
  }

  // Default icons based on transaction type context
  return { name: "wallet", library: "MaterialCommunityIcons" };
};

const PreviewTransactionScreen = ({ route, navigation }) => {
  const { transactionData, selectedDate } = route.params;
  const budgetHook = useBudgets();
  const { addTransaction } = useTransactions(budgetHook);
  const { categories } = useCategories();
  const { profile } = useProfile();

  const [amount, setAmount] = useState(
    transactionData.amount?.toString() || ""
  );
  const [description, setDescription] = useState(
    transactionData.description || ""
  );
  const [categoryId, setCategoryId] = useState(null);
  const [transactionType, setTransactionType] = useState(
    transactionData.type || "expense"
  );
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  // Initialize editable date from AI-extracted date or current date
  const getInitialDate = () => {
    if (transactionData.date) {
      return new Date(transactionData.date);
    }
    if (selectedDate) {
      return new Date(selectedDate);
    }
    return new Date();
  };
  
  const [editableDate, setEditableDate] = useState(getInitialDate());

  const handleTransactionTypeChange = (newType) => {
    setTransactionType(newType);

    // Reset category selection if current category is invalid for new type
    if (categoryId) {
      const selectedCategory = categories.find((c) => c.id === categoryId);
      if (selectedCategory) {
        const isSalaryCategory = selectedCategory.name
          .toLowerCase()
          .includes("salary");

        // If switching to expense and current category is salary, reset it
        if (newType === "expense" && isSalaryCategory) {
          setCategoryId(null);
        }
      }
    }
  };

  // Handle date change from date picker
  const handleDateChange = (event, date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (date) {
      const today = new Date();
      if (date > today) {
        Alert.alert("Invalid Date", "Cannot select future dates.");
        return;
      }
      setEditableDate(date);
    }
  };

  // Determine the transaction date - now uses editable date
  const getTransactionDate = () => {
    return moment(editableDate).toISOString();
  };

  const finalTransactionDate = getTransactionDate();
  const wasDateExtractedByAI = !!(
    transactionData.date ||
    (selectedDate && !moment(selectedDate).isSame(moment(), "day"))
  );

  useEffect(() => {
    // Try to match the category suggested by the AI to one of our existing categories
    const suggestedCategory = categories.find(
      (c) => c.name.toLowerCase() === transactionData.category?.toLowerCase()
    );
    if (suggestedCategory) {
      setCategoryId(suggestedCategory.id);
    }
  }, [transactionData, categories]);

  const handleSaveTransaction = async () => {
    if (!amount || !description || !categoryId) {
      Alert.alert(
        "Missing Information",
        "Please confirm all fields are correct."
      );
      return;
    }

    const transactionAmount = parseFloat(amount);

    // Validate budget constraints for pro mode expense transactions
    if (
      profile?.app_mode === "pro" &&
      transactionType === "expense" &&
      budgetHook.validateTransactionBudget
    ) {
      try {
        const validation = await budgetHook.validateTransactionBudget(
          categoryId,
          transactionAmount
        );

        if (!validation.canProceed) {
          Alert.alert("Budget Exceeded", validation.message, [
            {
              text: "Go to Budgets",
              onPress: () => {
                navigation.goBack(); // Close the modal first
                navigation.navigate("MainTabs", { screen: "Budgets" });
              },
              style: "default",
            },
            {
              text: "Cancel",
              style: "cancel",
            },
          ]);
          return;
        } else if (
          validation.message &&
          validation.message.includes("unallocated funds")
        ) {
          // Show warning for transactions that will use unallocated funds
          Alert.alert(
            "Budget Notice",
            validation.message + "\n\nDo you want to proceed?",
            [
              {
                text: "Cancel",
                style: "cancel",
              },
              {
                text: "Proceed",
                onPress: () => proceedWithSaveTransaction(transactionAmount),
                style: "default",
              },
            ]
          );
          return;
        }
      } catch (error) {
        console.error("Budget validation error:", error);
        // Continue with transaction if validation fails
      }
    }

    await proceedWithSaveTransaction(transactionAmount);
  };

  const proceedWithSaveTransaction = async (transactionAmount) => {
    setLoading(true);
    const finalData = {
      amount: transactionAmount,
      description,
      category_id: categoryId,
      type: transactionType, // Use the detected type from AI
      transaction_date: finalTransactionDate, // Use the determined date
    };
    const result = await addTransaction(finalData);
    setLoading(false);

    if (result) {
      // Go back two screens to the dashboard
      navigation.pop(2);
    } else {
      Alert.alert("Error", "Could not save transaction. Please try again.");
    }
  };

  return (
    <LinearGradient colors={["#071B26", "#09203F"]} style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Feather name="x" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Confirm Transaction</Text>
          <View style={{ width: 28 }} />
        </View>
        <ScrollView contentContainerStyle={styles.formContainer}>
          <Text style={styles.label}>Amount</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholderTextColor="#778"
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={styles.input}
            value={description}
            onChangeText={setDescription}
            placeholderTextColor="#778"
          />

          <Text style={styles.label}>Transaction Type</Text>
          <View style={styles.typeContainer}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                transactionType === "expense" && styles.activeTypeButton,
              ]}
              onPress={() => handleTransactionTypeChange("expense")}
            >
              <Feather
                name="minus-circle"
                size={20}
                color={transactionType === "expense" ? "#fff" : "#8899A6"}
              />
              <Text
                style={[
                  styles.typeText,
                  transactionType === "expense" && styles.activeTypeText,
                ]}
              >
                Expense
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeButton,
                transactionType === "income" && styles.activeTypeButton,
              ]}
              onPress={() => handleTransactionTypeChange("income")}
            >
              <Feather
                name="plus-circle"
                size={20}
                color={transactionType === "income" ? "#fff" : "#8899A6"}
              />
              <Text
                style={[
                  styles.typeText,
                  transactionType === "income" && styles.activeTypeText,
                ]}
              >
                Income
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Transaction Date</Text>
          <TouchableOpacity 
            style={styles.dateDisplay}
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.7}
          >
            <Feather name="calendar" size={20} color="#4ADE80" />
            <Text style={styles.dateText}>
              {moment(finalTransactionDate).format("dddd, MMMM DD, YYYY")}
            </Text>
            {wasDateExtractedByAI && (
              <View style={styles.parsedIndicator}>
                <Feather name="message-circle" size={16} color="#FBBF24" />
                <Text style={styles.parsedText}>
                  {transactionData.date ? "Bill Date" : "AI Parsed"}
                </Text>
              </View>
            )}
            <Feather name="edit-2" size={16} color="#8899A6" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
          
          {showDatePicker && (
            <DateTimePicker
              value={editableDate}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={handleDateChange}
              maximumDate={new Date()}
            />
          )}

          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryGrid}>
            {categories
              .filter((cat) => {
                // Only show categories that match the selected transaction type
                // If category doesn't have a type (for backward compatibility),
                // show it for expense transactions by default
                const categoryType = cat.type || "expense";
                return categoryType === transactionType;
              })
              .map((cat) => {
                const iconConfig = getCategoryIcon(cat.name);
                const IconComponent =
                  iconConfig.library === "MaterialCommunityIcons"
                    ? MaterialCommunityIcons
                    : Feather;

                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryChip,
                      categoryId === cat.id && styles.activeCategoryChip,
                    ]}
                    onPress={() => setCategoryId(cat.id)}
                  >
                    <View style={styles.categoryChipContent}>
                      <View
                        style={[
                          styles.categoryIconContainer,
                          { backgroundColor: cat.color || "#8899A6" },
                        ]}
                      >
                        <IconComponent
                          name={iconConfig.name}
                          size={16}
                          color="#fff"
                        />
                      </View>
                      <Text style={styles.categoryText}>{cat.name}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            {/* Show message if no categories available for selected type */}
            {categories.filter((c) => {
              const categoryType = c.type || "expense";
              return categoryType === transactionType;
            }).length === 0 && (
              <View style={styles.noCategoriesContainer}>
                <Feather name="info" size={20} color="#8899A6" />
                <Text style={styles.noCategoriesText}>
                  No {transactionType} categories available.{"\n"}
                  <Text
                    style={styles.linkText}
                    onPress={() => navigation.navigate("ManageCategories")}
                  >
                    Add new categories
                  </Text>
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveTransaction}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Confirm and Save</Text>
            )}
          </TouchableOpacity>
        </View>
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
    paddingTop: 40, // Added top padding of 20 extra (total 40 for better spacing)
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  formContainer: { paddingHorizontal: 20, paddingBottom: 100 },
  label: { color: "#ccc", fontSize: 16, marginBottom: 10, marginTop: 20 },
  input: {
    backgroundColor: "rgba(255,255,255,0.1)",
    color: "#fff",
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
  },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap" },
  categoryChip: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    margin: 5,
    borderWidth: 2,
    borderColor: "transparent",
  },
  activeCategoryChip: {
    backgroundColor: "#00AFFF",
    borderColor: "#00AFFF",
  },
  categoryChipContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  categoryIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryText: { color: "#fff", fontSize: 14, fontWeight: "500" },
  noCategoriesContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 10,
    margin: 5,
  },
  noCategoriesText: {
    color: "#8899A6",
    fontSize: 14,
    textAlign: "center",
    marginLeft: 10,
    lineHeight: 20,
  },
  linkText: {
    color: "#007BFF",
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  typeContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 25,
    padding: 5,
    marginBottom: 10,
  },
  typeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    gap: 8,
  },
  activeTypeButton: {
    backgroundColor: "#007BFF",
  },
  typeText: {
    color: "#8899A6",
    fontWeight: "600",
  },
  activeTypeText: {
    color: "#fff",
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
  dateDisplay: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(74, 222, 128, 0.1)",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "rgba(74, 222, 128, 0.3)",
  },
  dateText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 10,
    flex: 1,
  },
  parsedIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(251, 191, 36, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 10,
  },
  parsedText: {
    color: "#FBBF24",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },
});

export default PreviewTransactionScreen;
