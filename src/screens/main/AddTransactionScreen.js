import React, { useState, useRef, useEffect } from "react";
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
  Dimensions,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import DateTimePicker from "@react-native-community/datetimepicker";
import moment from "moment";
import { useTransactions } from "../../hooks/useTransactions";
import { useBudgets } from "../../hooks/useBudgets";
import { useCategories } from "../../hooks/useCategories";
import { useProfile } from "../../contexts/ProfileContext";
import { COLORS } from "../../constants/colors";

const { width } = Dimensions.get("window");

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

const AddTransactionScreen = ({ navigation, route }) => {
  const initialType = route?.params?.initialType || "expense";
  const validTypes = ["income", "expense"];
  const [type, setType] = useState(
    validTypes.includes(initialType) ? initialType : "expense"
  );
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const descriptionInputRef = useRef(null);
  const notesInputRef = useRef(null);

  const budgetHook = useBudgets();
  const { addTransaction } = useTransactions(budgetHook);
  const { categories } = useCategories();
  const { profile } = useProfile();

  const handleTypeChange = (newType) => {
    setType(newType);
    setCategoryId(null);
  };

  const handleDateChange = (event, date) => {
    setShowDatePicker(false);
    if (date) {
      const today = new Date();
      if (date > today) {
        Alert.alert("Invalid Date", "Cannot select future dates.");
        return;
      }
      setSelectedDate(date);
    }
  };

  const formatDate = (date) => {
    return moment(date).format("DD MMM YYYY");
  };

  const handleAddTransaction = async () => {
    if (!amount || !description || !categoryId) {
      Alert.alert(
        "Missing Information",
        "Please fill in amount, description, and select a category."
      );
      return;
    }

    const transactionAmount = parseFloat(amount);

    if (
      profile?.app_mode === "pro" &&
      type === "expense" &&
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
                navigation.goBack();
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
                onPress: () => proceedWithTransaction(transactionAmount),
                style: "default",
              },
            ]
          );
          return;
        }
      } catch (error) {
        console.error("Budget validation error:", error);
      }
    }

    await proceedWithTransaction(transactionAmount);
  };

  const proceedWithTransaction = async (transactionAmount) => {
    setLoading(true);
    const transactionData = {
      amount: transactionAmount,
      description,
      category_id: categoryId,
      type,
      notes,
      transaction_date: moment(selectedDate).toISOString(),
    };
    const result = await addTransaction(transactionData);
    setLoading(false);

    if (result) {
      navigation.goBack();
    } else {
      Alert.alert("Error", "Could not add transaction. Please try again.");
    }
  };

  const filteredCategories = categories.filter((c) => {
    const categoryType = c.type || "expense";
    return categoryType === type;
  });

  return (
    <LinearGradient colors={["#0f172a", "#1e293b"]} style={styles.container}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Feather name="x" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Transaction</Text>
          <View style={{ width: 40 }} />
        </View>

        <KeyboardAvoidingView
          style={styles.keyboardAvoidingView}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Type Selector */}
            <View style={styles.typeSelectorContainer}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  type === "expense" && styles.activeTypeButtonExpense,
                ]}
                onPress={() => handleTypeChange("expense")}
              >
                <Feather
                  name="trending-down"
                  size={18}
                  color={type === "expense" ? "#fff" : "#94a3b8"}
                />
                <Text
                  style={[
                    styles.typeButtonText,
                    type === "expense" && styles.activeTypeText,
                  ]}
                >
                  Expense
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  type === "income" && styles.activeTypeButtonIncome,
                ]}
                onPress={() => handleTypeChange("income")}
              >
                <Feather
                  name="trending-up"
                  size={18}
                  color={type === "income" ? "#fff" : "#94a3b8"}
                />
                <Text
                  style={[
                    styles.typeButtonText,
                    type === "income" && styles.activeTypeText,
                  ]}
                >
                  Income
                </Text>
              </TouchableOpacity>
            </View>

            {/* Amount Input */}
            <View style={styles.amountContainer}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0"
                placeholderTextColor="rgba(255,255,255,0.3)"
                keyboardType="numeric"
                value={amount}
                onChangeText={setAmount}
                returnKeyType="next"
                onSubmitEditing={() => descriptionInputRef.current?.focus()}
                autoFocus
              />
            </View>

            {/* Main Form Card */}
            <BlurView intensity={20} tint="dark" style={styles.formCard}>
              {/* Date Picker */}
              <TouchableOpacity
                style={styles.dateRow}
                onPress={() => setShowDatePicker(true)}
              >
                <View style={styles.dateIconContainer}>
                  <Feather name="calendar" size={20} color="#38bdf8" />
                </View>
                <View style={styles.dateTextContainer}>
                  <Text style={styles.dateLabel}>Date</Text>
                  <Text style={styles.dateValue}>
                    {formatDate(selectedDate)}
                  </Text>
                </View>
                <Feather name="chevron-right" size={20} color="#64748b" />
              </TouchableOpacity>

              <View style={styles.divider} />

              {/* Description Input */}
              <View style={styles.inputRow}>
                <View style={styles.inputIconContainer}>
                  <Feather name="file-text" size={20} color="#a855f7" />
                </View>
                <View style={styles.inputTextContainer}>
                  <Text style={styles.inputLabel}>Description</Text>
                  <TextInput
                    ref={descriptionInputRef}
                    style={styles.textInput}
                    placeholder="What is this for?"
                    placeholderTextColor="#64748b"
                    value={description}
                    onChangeText={setDescription}
                    returnKeyType="next"
                    onSubmitEditing={() => {
                      if (categoryId) notesInputRef.current?.focus();
                    }}
                  />
                </View>
              </View>

              <View style={styles.divider} />

              {/* Category Selection */}
              <View style={styles.categorySection}>
                <Text style={styles.sectionTitle}>Category</Text>
                <View style={styles.categoryGrid}>
                  {filteredCategories.map((cat) => {
                    const iconConfig = getCategoryIcon(cat.name);
                    const IconComponent =
                      iconConfig.library === "MaterialCommunityIcons"
                        ? MaterialCommunityIcons
                        : Feather;
                    const isSelected = categoryId === cat.id;

                    return (
                      <TouchableOpacity
                        key={cat.id}
                        style={[
                          styles.categoryItem,
                          isSelected && styles.categoryItemActive,
                          isSelected && { borderColor: cat.color || "#3b82f6" },
                        ]}
                        onPress={() => setCategoryId(cat.id)}
                      >
                        <View
                          style={[
                            styles.categoryIconCircle,
                            {
                              backgroundColor: isSelected
                                ? cat.color || "#3b82f6"
                                : "rgba(255,255,255,0.05)",
                            },
                          ]}
                        >
                          <IconComponent
                            name={iconConfig.name}
                            size={20}
                            color={isSelected ? "#fff" : cat.color || "#94a3b8"}
                          />
                        </View>
                        <Text
                          style={[
                            styles.categoryName,
                            isSelected && styles.categoryNameActive,
                          ]}
                          numberOfLines={1}
                        >
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}

                  {/* Add New Category Button */}
                  <TouchableOpacity
                    style={styles.categoryItem}
                    onPress={() => navigation.navigate("ManageCategories")}
                  >
                    <View
                      style={[
                        styles.categoryIconCircle,
                        styles.addCategoryCircle,
                      ]}
                    >
                      <Feather name="plus" size={20} color="#fff" />
                    </View>
                    <Text style={styles.categoryName}>Add New</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.divider} />

              {/* Notes Input */}
              <View style={styles.inputRow}>
                <View style={styles.inputIconContainer}>
                  <Feather name="align-left" size={20} color="#10b981" />
                </View>
                <View style={styles.inputTextContainer}>
                  <Text style={styles.inputLabel}>Notes (Optional)</Text>
                  <TextInput
                    ref={notesInputRef}
                    style={[styles.textInput, { height: 60 }]}
                    placeholder="Add extra details..."
                    placeholderTextColor="#64748b"
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    textAlignVertical="top"
                  />
                </View>
              </View>
            </BlurView>
          </ScrollView>

          {/* Footer Action */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleAddTransaction}
              disabled={loading}
            >
              <LinearGradient
                colors={
                  type === "expense"
                    ? ["#ef4444", "#b91c1c"]
                    : ["#10b981", "#059669"]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.saveButtonGradient}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Feather name="check" size={24} color="#fff" />
                    <Text style={styles.saveButtonText}>Save Transaction</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>

        {showDatePicker && (
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={handleDateChange}
            maximumDate={new Date()}
          />
        )}
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 40 : 10,
    paddingBottom: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  typeSelectorContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(30, 41, 59, 0.5)",
    borderRadius: 16,
    padding: 4,
    marginBottom: 30,
  },
  typeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  activeTypeButtonExpense: {
    backgroundColor: "#ef4444",
  },
  activeTypeButtonIncome: {
    backgroundColor: "#10b981",
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#94a3b8",
  },
  activeTypeText: {
    color: "#fff",
  },
  amountContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
  },
  currencySymbol: {
    fontSize: 40,
    fontWeight: "bold",
    color: "#fff",
    marginRight: 5,
  },
  amountInput: {
    fontSize: 56,
    fontWeight: "bold",
    color: "#fff",
    minWidth: 100,
    textAlign: "center",
  },
  formCard: {
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    padding: 5,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
  },
  dateIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  dateTextContainer: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 2,
  },
  dateValue: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "500",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.05)",
    marginLeft: 70,
  },
  inputRow: {
    flexDirection: "row",
    padding: 15,
  },
  inputIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  inputTextContainer: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 5,
  },
  textInput: {
    fontSize: 16,
    color: "#fff",
    padding: 0,
  },
  categorySection: {
    padding: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#94a3b8",
    marginBottom: 15,
    marginLeft: 5,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },
  categoryItem: {
    width: "25%", // 4 items per row
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: "transparent",
    borderRadius: 16,
    paddingVertical: 5,
  },
  categoryItemActive: {
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  categoryIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  addCategoryCircle: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderStyle: "dashed",
  },
  categoryName: {
    fontSize: 12,
    color: "#94a3b8",
    textAlign: "center",
  },
  categoryNameActive: {
    color: "#fff",
    fontWeight: "600",
  },
  footer: {
    padding: 20,
    paddingBottom: Platform.OS === "ios" ? 30 : 20,
  },
  saveButton: {
    borderRadius: 20,
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  saveButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 10,
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
});

export default AddTransactionScreen;
