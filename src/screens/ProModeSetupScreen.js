import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import ScreenWrapper from "../components/layout/ScreenWrapper";
import { useProfile } from "../contexts/ProfileContext";
import { useCategories } from "../hooks/useCategories";
import { useBudgets } from "../hooks/useBudgets";
import { useTransactions } from "../hooks/useTransactions";
import { useGoals } from "../hooks/useGoals";
import { useSavingsPlans } from "../hooks/useSavingsPlans";
import GoalDatePicker from "../components/common/GoalDatePicker";
import moment from "moment";

const ProModeSetupScreen = ({ navigation }) => {
  const { profile, updateProfile } = useProfile();
  const { categories } = useCategories();
  const { setMonthlyBudgetAmount, addCategoryBudget } = useBudgets();
  const { transactions } = useTransactions();
  const { addGoal } = useGoals();
  const { createSavingsPlan } = useSavingsPlans();

  const [currentStep, setCurrentStep] = useState(1);
  const [totalBudget, setTotalBudget] = useState("");
  const [categoryAllocations, setCategoryAllocations] = useState({});
  const [savingsGoals, setSavingsGoals] = useState([]);
  const [newGoal, setNewGoal] = useState({
    title: "",
    target_amount: "",
    target_date: "",
  });
  const [showPreviousAnalysis, setShowPreviousAnalysis] = useState(false);
  const [previousMonthData, setPreviousMonthData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Animation refs
  const stepAnimated = useRef(new Animated.Value(0)).current;
  const progressAnimated = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Check if user has previous month data for analysis
    checkPreviousMonthData();

    // Animate step entrance
    Animated.timing(stepAnimated, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    // Update progress bar
    Animated.timing(progressAnimated, {
      toValue: currentStep / 4,
      duration: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [currentStep]);

  const checkPreviousMonthData = () => {
    const lastMonth = moment().subtract(1, "month");
    const lastMonthTransactions = transactions.filter(
      (t) =>
        moment(t.transaction_date).format("YYYY-MM") ===
        lastMonth.format("YYYY-MM")
    );

    if (lastMonthTransactions.length > 0) {
      // Calculate previous month spending by category
      const categorySpending = {};
      let totalSpent = 0;

      lastMonthTransactions
        .filter((t) => t.type === "expense")
        .forEach((t) => {
          const categoryName = t.categories?.name || "Other";
          categorySpending[categoryName] =
            (categorySpending[categoryName] || 0) + Number(t.amount);
          totalSpent += Number(t.amount);
        });

      setPreviousMonthData({
        month: lastMonth.format("MMMM YYYY"),
        totalSpent,
        categorySpending,
      });
      setShowPreviousAnalysis(true);
    }
  };

  const handleTotalBudgetNext = () => {
    if (
      !totalBudget ||
      isNaN(Number(totalBudget)) ||
      Number(totalBudget) <= 0
    ) {
      Alert.alert("Invalid Amount", "Please enter a valid budget amount");
      return;
    }
    setCurrentStep(2);
  };

  const handleCategoryAllocation = (categoryId, amount) => {
    // Allow clearing the input
    if (amount === "") {
      setCategoryAllocations((prev) => ({
        ...prev,
        [categoryId]: amount,
      }));
      return;
    }

    const numericAmount = Number(amount);

    // Calculate total allocated by other categories
    const otherAllocationsTotal = Object.entries(categoryAllocations).reduce(
      (sum, [key, value]) => {
        if (key.toString() === categoryId.toString()) return sum;
        return sum + (Number(value) || 0);
      },
      0
    );

    const remainingBudget = Number(totalBudget) - otherAllocationsTotal;

    if (numericAmount > remainingBudget) {
      Alert.alert(
        "Budget Limit Exceeded",
        `You cannot allocate more than the remaining budget of ₹${remainingBudget.toLocaleString()}`
      );
      return;
    }

    setCategoryAllocations((prev) => ({
      ...prev,
      [categoryId]: amount,
    }));
  };

  const getTotalAllocated = () => {
    return Object.values(categoryAllocations).reduce(
      (sum, amount) => sum + (Number(amount) || 0),
      0
    );
  };

  const getUnallocatedAmount = () => {
    return Number(totalBudget) - getTotalAllocated();
  };

  const handleCategoryNext = () => {
    const unallocated = getUnallocatedAmount();

    if (unallocated < 0) {
      Alert.alert(
        "Over Budget",
        "You have allocated more than your total budget. Please adjust your allocations."
      );
      return;
    }

    // Check if all displayed categories have an allocation
    const relevantCategories = categories.filter(
      (category) =>
        category.type === "expense" &&
        !category.name.toLowerCase().includes("salary")
    );

    const incompleteCategories = relevantCategories.filter((category) => {
      const amount = categoryAllocations[category.id];
      return !amount || Number(amount) <= 0;
    });

    if (incompleteCategories.length > 0) {
      Alert.alert(
        "Incomplete Allocation",
        "Please allocate a budget amount for all categories before proceeding."
      );
      return;
    }

    setCurrentStep(3);
  };

  const addSavingsGoal = () => {
    if (!newGoal.title || !newGoal.target_amount) {
      Alert.alert(
        "Missing Information",
        "Please enter goal title and target amount"
      );
      return;
    }

    const goal = {
      id: Date.now(), // Temporary ID for local state
      title: newGoal.title,
      target_amount: Number(newGoal.target_amount),
      target_date:
        newGoal.target_date || moment().add(12, "months").format("YYYY-MM-DD"),
      current_amount: 0,
    };

    setSavingsGoals((prev) => [...prev, goal]);
    setNewGoal({ title: "", target_amount: "", target_date: "" });
  };

  const removeSavingsGoal = (goalId) => {
    setSavingsGoals((prev) => prev.filter((goal) => goal.id !== goalId));
  };

  const handleFinalizeBudget = async () => {
    setIsLoading(true);

    try {
      // Set the monthly budget with unallocated funds
      const unallocatedAmount = getUnallocatedAmount();
      await setMonthlyBudgetAmount(Number(totalBudget), unallocatedAmount);

      // Add category budgets
      for (const [categoryId, amount] of Object.entries(categoryAllocations)) {
        if (amount && Number(amount) > 0) {
          await addCategoryBudget({
            category_id: Number(categoryId),
            amount: Number(amount),
            end_date: moment().endOf("month").format("YYYY-MM-DD"),
          });
        }
      }

      // Create savings goals with equal allocation percentages
      if (savingsGoals.length > 0) {
        const equalPercentage = 100 / savingsGoals.length;

        for (const goal of savingsGoals) {
          await createSavingsPlan(
            {
              title: goal.title,
              target_amount: goal.target_amount,
              target_date: goal.target_date,
              current_amount: 0,
            },
            equalPercentage
          );
        }
      }

      // Mark Pro Mode setup as completed
      const profileUpdateSuccess = await updateProfile({
        pro_setup_completed: true,
      });

      if (!profileUpdateSuccess) {
        throw new Error("Failed to update profile setup status");
      }

      console.log("✅ Pro mode setup completed successfully");

      // App.js will handle navigation automatically after profile update
      console.log("✅ Pro mode setup complete - App.js will handle navigation");

      // Small delay to ensure UI update is processed
      setTimeout(() => {
        console.log("✅ Navigation should occur now");
      }, 100);
    } catch (error) {
      console.error("Error setting up budget:", error);

      // Provide more specific error messages
      let errorMessage = "Failed to set up budget. Please try again.";
      if (error.message) {
        errorMessage = `Setup failed: ${error.message}`;
      }

      Alert.alert("Setup Error", errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const applyPreviousMonthBudget = () => {
    if (previousMonthData) {
      // Add 10% buffer to previous month's spending
      const suggestedTotal = Math.ceil(previousMonthData.totalSpent * 1.1);
      setTotalBudget(suggestedTotal.toString());

      // Set category allocations based on previous spending
      const newAllocations = {};
      categories.forEach((category) => {
        const previousSpending =
          previousMonthData.categorySpending[category.name] || 0;
        if (previousSpending > 0) {
          // Add 10% buffer to each category
          const categoryId = category.id.toString();
          newAllocations[categoryId] = Math.ceil(
            previousSpending * 1.1
          ).toString();
        }
      });
      setCategoryAllocations(newAllocations);
      setCurrentStep(2);
    }
  };

  const renderStep1 = () => (
    <Animated.View
      style={[
        styles.stepContainer,
        {
          opacity: stepAnimated,
          transform: [
            {
              translateY: stepAnimated.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.stepHeader}>
        <MaterialCommunityIcons name="wallet" size={48} color="#60A5FA" />
        <Text style={styles.stepTitle}>Set Your Monthly Budget</Text>
        <Text style={styles.stepDescription}>
          Enter your total available budget for this month
        </Text>
      </View>

      {showPreviousAnalysis && previousMonthData && (
        <TouchableOpacity
          style={styles.analysisCard}
          onPress={applyPreviousMonthBudget}
        >
          <BlurView intensity={20} style={styles.analysisBlur}>
            <LinearGradient
              colors={["rgba(96, 165, 250, 0.2)", "rgba(59, 130, 246, 0.1)"]}
              style={styles.analysisGradient}
            >
              <View style={styles.analysisHeader}>
                <Feather name="trending-up" size={24} color="#60A5FA" />
                <Text style={styles.analysisTitle}>
                  Analyze Previous Month's Expenses
                </Text>
              </View>
              <Text style={styles.analysisSubtitle}>
                {previousMonthData.month} • Spent ₹
                {previousMonthData.totalSpent.toLocaleString()}
              </Text>
              <View style={styles.analysisButton}>
                <Text style={styles.analysisButtonText}>
                  Set this for current month
                </Text>
                <Feather name="arrow-right" size={16} color="#60A5FA" />
              </View>
            </LinearGradient>
          </BlurView>
        </TouchableOpacity>
      )}

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Total Monthly Budget</Text>
        <View style={styles.currencyInputContainer}>
          <Text style={styles.currencySymbol}>₹</Text>
          <TextInput
            style={styles.budgetInput}
            value={totalBudget}
            onChangeText={setTotalBudget}
            placeholder="40,000"
            placeholderTextColor="#8899A6"
            keyboardType="numeric"
            returnKeyType="next"
            onSubmitEditing={handleTotalBudgetNext}
          />
        </View>
      </View>

      <TouchableOpacity
        style={styles.nextButton}
        onPress={handleTotalBudgetNext}
      >
        <LinearGradient
          colors={["#60A5FA", "#3B82F6"]}
          style={styles.nextButtonGradient}
        >
          <Text style={styles.nextButtonText}>Next</Text>
          <Feather name="arrow-right" size={20} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderStep2 = () => (
    <Animated.View
      style={[
        styles.stepContainer,
        {
          opacity: stepAnimated,
          transform: [
            {
              translateY: stepAnimated.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.stepHeader}>
        <MaterialCommunityIcons name="chart-pie" size={48} color="#60A5FA" />
        <Text style={styles.stepTitle}>Allocate by Category</Text>
        <Text style={styles.stepDescription}>
          Distribute your ₹{Number(totalBudget).toLocaleString()} budget across
          categories
        </Text>
      </View>

      <View style={styles.allocationSummary}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total Budget:</Text>
          <Text style={styles.summaryValue}>
            ₹{Number(totalBudget).toLocaleString()}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Allocated:</Text>
          <Text style={styles.summaryValue}>
            ₹{getTotalAllocated().toLocaleString()}
          </Text>
        </View>
        <View style={[styles.summaryRow, styles.unallocatedRow]}>
          <Text style={styles.summaryLabel}>Unallocated Buffer:</Text>
          <Text
            style={[
              styles.summaryValue,
              { color: getUnallocatedAmount() >= 0 ? "#4ADE80" : "#EF4444" },
            ]}
          >
            ₹{getUnallocatedAmount().toLocaleString()}
          </Text>
        </View>
      </View>

      <Text style={styles.categoriesHint}>
        Allocate budget for each category (scroll to see all categories)
      </Text>

      <ScrollView
        style={styles.categoriesContainer}
        showsVerticalScrollIndicator={true}
        nestedScrollEnabled={true}
        contentContainerStyle={{ paddingBottom: 10 }}
      >
        {categories
          .filter(
            (category) =>
              category.type === "expense" && // Only show expense categories
              !category.name.toLowerCase().includes("salary")
          )
          .map((category) => (
            <View key={category.id} style={styles.categoryAllocationCard}>
              <View style={styles.categoryHeader}>
                <View
                  style={[
                    styles.categoryColor,
                    { backgroundColor: category.color },
                  ]}
                />
                <Text style={styles.categoryName}>{category.name}</Text>
              </View>
              <View style={styles.categoryInputContainer}>
                <Text style={styles.currencySymbol}>₹</Text>
                <TextInput
                  style={styles.categoryInput}
                  value={categoryAllocations[category.id] || ""}
                  onChangeText={(value) =>
                    handleCategoryAllocation(category.id, value)
                  }
                  placeholder="0"
                  placeholderTextColor="#8899A6"
                  keyboardType="numeric"
                />
              </View>
            </View>
          ))}
      </ScrollView>

      <View style={styles.stepButtonsContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setCurrentStep(1)}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.nextButton}
          onPress={handleCategoryNext}
        >
          <LinearGradient
            colors={["#60A5FA", "#3B82F6"]}
            style={styles.nextButtonGradient}
          >
            <Text style={styles.nextButtonText}>Next</Text>
            <Feather name="arrow-right" size={20} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderStep3 = () => (
    <Animated.View
      style={[
        styles.stepContainer,
        {
          opacity: stepAnimated,
          transform: [
            {
              translateY: stepAnimated.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.stepHeader}>
        <MaterialCommunityIcons name="trophy" size={48} color="#60A5FA" />
        <Text style={styles.stepTitle}>Set Savings Goals (Optional)</Text>
        <Text style={styles.stepDescription}>
          Create savings goals to automatically allocate unallocated funds, or
          skip this step to proceed
        </Text>
      </View>

      <View style={styles.goalInputContainer}>
        <Text style={styles.inputLabel}>Add New Goal</Text>

        <View style={styles.goalInputRow}>
          <TextInput
            style={[styles.goalInput, { flex: 2 }]}
            value={newGoal.title}
            onChangeText={(value) =>
              setNewGoal((prev) => ({ ...prev, title: value }))
            }
            placeholder="Goal name (e.g., Vacation)"
            placeholderTextColor="#8899A6"
          />
        </View>

        <View style={styles.goalAmountInputContainer}>
          <Text style={styles.goalAmountLabel}>Target Amount</Text>
          <View style={styles.goalAmountInput}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput
              style={styles.goalAmountTextInput}
              value={newGoal.target_amount}
              onChangeText={(value) =>
                setNewGoal((prev) => ({ ...prev, target_amount: value }))
              }
              placeholder="50,000"
              placeholderTextColor="#8899A6"
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.goalDateContainer}>
          <Text style={styles.goalAmountLabel}>Target Date</Text>
          <GoalDatePicker
            value={newGoal.target_date}
            onDateChange={(date) =>
              setNewGoal((prev) => ({ ...prev, target_date: date }))
            }
            placeholder="When do you want to achieve this?"
            style={styles.goalDatePicker}
          />
        </View>

        <TouchableOpacity style={styles.addGoalButton} onPress={addSavingsGoal}>
          <MaterialCommunityIcons name="plus" size={20} color="#60A5FA" />
          <Text style={styles.addGoalText}>Add Goal</Text>
        </TouchableOpacity>
      </View>

      {savingsGoals.length > 0 && (
        <ScrollView
          style={styles.goalsContainer}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.goalsTitle}>Your Savings Goals</Text>
          {savingsGoals.map((goal) => (
            <View key={goal.id} style={styles.goalCard}>
              <View style={styles.goalCardContent}>
                <Text style={styles.goalTitle}>{goal.title}</Text>
                <Text style={styles.goalAmount}>
                  ₹{goal.target_amount.toLocaleString()}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => removeSavingsGoal(goal.id)}
                style={styles.removeGoalButton}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={20}
                  color="#EF4444"
                />
              </TouchableOpacity>
            </View>
          ))}
          <Text style={styles.allocationNote}>
            Unallocated funds will be distributed equally among all goals at
            month-end
          </Text>
        </ScrollView>
      )}

      <TouchableOpacity
        style={styles.skipButtonFullWidth}
        onPress={() => setCurrentStep(4)}
      >
        <Text style={styles.skipButtonText}>Skip this step</Text>
      </TouchableOpacity>

      <View style={styles.stepButtonsContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setCurrentStep(2)}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.nextButton}
          onPress={() => setCurrentStep(4)}
        >
          <LinearGradient
            colors={["#60A5FA", "#3B82F6"]}
            style={styles.nextButtonGradient}
          >
            <Text style={styles.nextButtonText}>Review</Text>
            <Feather name="arrow-right" size={20} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderStep4 = () => (
    <Animated.View
      style={[
        styles.stepContainer,
        {
          opacity: stepAnimated,
          transform: [
            {
              translateY: stepAnimated.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.stepHeader}>
        <MaterialCommunityIcons name="check-circle" size={48} color="#4ADE80" />
        <Text style={styles.stepTitle}>Review Your Setup</Text>
        <Text style={styles.stepDescription}>
          Confirm your budget allocation and savings goals for{" "}
          {moment().format("MMMM YYYY")}
        </Text>
      </View>

      <View style={styles.reviewCard}>
        <BlurView intensity={20} style={styles.reviewBlur}>
          <LinearGradient
            colors={["rgba(255,255,255,0.1)", "rgba(255,255,255,0.05)"]}
            style={styles.reviewGradient}
          >
            <Text style={styles.reviewTitle}>Budget Summary</Text>

            <View style={styles.reviewRow}>
              <Text style={styles.reviewLabel}>Total Budget</Text>
              <Text style={styles.reviewValue}>
                ₹{Number(totalBudget).toLocaleString()}
              </Text>
            </View>

            {Object.entries(categoryAllocations).map(([categoryId, amount]) => {
              const category = categories.find(
                (c) => c.id.toString() === categoryId
              );
              if (!amount || Number(amount) <= 0) return null;

              return (
                <View key={categoryId} style={styles.reviewRow}>
                  <View style={styles.reviewCategoryLabel}>
                    <View
                      style={[
                        styles.smallCategoryColor,
                        { backgroundColor: category?.color },
                      ]}
                    />
                    <Text style={styles.reviewLabel}>{category?.name}</Text>
                  </View>
                  <Text style={styles.reviewValue}>
                    ₹{Number(amount).toLocaleString()}
                  </Text>
                </View>
              );
            })}

            <View style={[styles.reviewRow, styles.unallocatedReviewRow]}>
              <Text style={styles.reviewLabel}>Unallocated Buffer</Text>
              <Text style={[styles.reviewValue, styles.unallocatedValue]}>
                ₹{getUnallocatedAmount().toLocaleString()}
              </Text>
            </View>
          </LinearGradient>
        </BlurView>
      </View>

      {savingsGoals.length > 0 && (
        <View style={styles.reviewCard}>
          <BlurView intensity={20} style={styles.reviewBlur}>
            <LinearGradient
              colors={["rgba(74, 222, 128, 0.1)", "rgba(34, 197, 94, 0.05)"]}
              style={styles.reviewGradient}
            >
              <Text style={styles.reviewTitle}>Savings Goals</Text>

              {savingsGoals.map((goal, index) => (
                <View key={goal.id} style={styles.reviewRow}>
                  <View style={styles.reviewGoalLabel}>
                    <MaterialCommunityIcons
                      name="trophy"
                      size={16}
                      color="#4ADE80"
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.reviewLabel}>{goal.title}</Text>
                  </View>
                  <Text style={styles.reviewValue}>
                    ₹{goal.target_amount.toLocaleString()}
                  </Text>
                </View>
              ))}

              <View style={[styles.reviewRow, styles.goalsInfoRow]}>
                <Text style={styles.goalsInfoText}>
                  Unallocated funds will be distributed equally among all goals
                  at month-end
                </Text>
              </View>
            </LinearGradient>
          </BlurView>
        </View>
      )}

      <View style={styles.finalButtonsContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setCurrentStep(3)}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.finishButton, { opacity: isLoading ? 0.7 : 1 }]}
          onPress={handleFinalizeBudget}
          disabled={isLoading}
        >
          <LinearGradient
            colors={["#4ADE80", "#22C55E"]}
            style={styles.finishButtonGradient}
          >
            <Text style={styles.finishButtonText}>
              {isLoading ? "Setting up..." : "Complete Setup"}
            </Text>
            {!isLoading && <Feather name="check" size={20} color="#fff" />}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBackground}>
            <Animated.View
              style={[
                styles.progressBar,
                {
                  width: progressAnimated.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0%", "100%"],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>Step {currentStep} of 4</Text>
        </View>

        {/* Step Content */}
        <ScrollView
          style={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          {currentStep === 4 && renderStep4()}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  progressBackground: {
    height: 4,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 2,
    marginBottom: 10,
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#60A5FA",
    borderRadius: 2,
  },
  progressText: {
    color: "#8899A6",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
  },
  contentContainer: {
    flex: 1,
  },
  stepContainer: {
    padding: 20,
  },
  stepHeader: {
    alignItems: "center",
    marginBottom: 30,
  },
  stepHeaderWithSkip: {
    position: "relative",
    marginBottom: 30,
  },
  skipButtonTopRight: {
    position: "absolute",
    top: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 193, 7, 0.15)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 193, 7, 0.4)",
    shadowColor: "rgba(255, 193, 7, 0.3)",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  skipButtonTopRightText: {
    color: "#FFC107",
    fontSize: 14,
    fontWeight: "600",
    marginRight: 6,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginTop: 15,
    marginBottom: 10,
  },
  stepDescription: {
    fontSize: 16,
    color: "#8899A6",
    textAlign: "center",
    lineHeight: 24,
  },
  categoriesHint: {
    fontSize: 14,
    color: "#8899A6",
    textAlign: "center",
    marginBottom: 15,
    fontStyle: "italic",
  },
  analysisCard: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 30,
  },
  analysisBlur: {
    borderRadius: 16,
  },
  analysisGradient: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.3)",
  },
  analysisHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  analysisTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 10,
  },
  analysisSubtitle: {
    fontSize: 14,
    color: "#8899A6",
    marginBottom: 15,
  },
  analysisButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  analysisButtonText: {
    fontSize: 16,
    color: "#60A5FA",
    fontWeight: "600",
  },
  inputContainer: {
    marginBottom: 30,
  },
  inputLabel: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
    marginBottom: 10,
  },
  currencyInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 16,
  },
  currencySymbol: {
    fontSize: 24,
    color: "#60A5FA",
    fontWeight: "bold",
    marginRight: 10,
  },
  budgetInput: {
    flex: 1,
    fontSize: 24,
    color: "#fff",
    fontWeight: "bold",
    paddingVertical: 16,
  },
  nextButton: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  nextButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 10,
  },
  nextButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  allocationSummary: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  unallocatedRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
  },
  summaryLabel: {
    fontSize: 16,
    color: "#8899A6",
    fontWeight: "500",
  },
  summaryValue: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
  },
  categoriesContainer: {
    maxHeight: 400,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  categoryAllocationCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  categoryColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  categoryName: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "500",
  },
  categoryInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 8,
    paddingHorizontal: 12,
    minWidth: 100,
  },
  categoryInput: {
    flex: 1,
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
    paddingVertical: 8,
    textAlign: "right",
  },
  reviewCard: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 30,
  },
  reviewBlur: {
    borderRadius: 16,
  },
  reviewGradient: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  reviewTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 20,
    textAlign: "center",
  },
  reviewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  unallocatedReviewRow: {
    borderBottomWidth: 0,
    marginTop: 10,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: "rgba(74, 222, 128, 0.3)",
  },
  reviewCategoryLabel: {
    flexDirection: "row",
    alignItems: "center",
  },
  reviewGoalLabel: {
    flexDirection: "row",
    alignItems: "center",
  },
  smallCategoryColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  reviewLabel: {
    fontSize: 16,
    color: "#8899A6",
    fontWeight: "500",
  },
  reviewValue: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
  },
  unallocatedValue: {
    color: "#4ADE80",
    fontWeight: "bold",
  },
  goalsInfoRow: {
    borderBottomWidth: 0,
    marginTop: 10,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(74, 222, 128, 0.3)",
  },
  goalsInfoText: {
    fontSize: 14,
    color: "#8899A6",
    fontStyle: "italic",
    textAlign: "center",
    lineHeight: 18,
  },
  finalButtonsContainer: {
    flexDirection: "row",
    gap: 15,
  },
  backButton: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  backButtonText: {
    color: "#8899A6",
    fontSize: 16,
    fontWeight: "600",
  },
  finishButton: {
    flex: 2,
    borderRadius: 12,
    overflow: "hidden",
  },
  finishButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 10,
  },
  finishButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },

  // Goals step styles
  goalInputContainer: {
    marginBottom: 30,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  goalInputRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  goalInput: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: "#fff",
    flex: 1,
  },
  goalAmountInputContainer: {
    marginBottom: 15,
  },
  goalDateContainer: {
    marginBottom: 15,
  },
  goalDatePicker: {
    marginTop: 0,
  },
  goalAmountLabel: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
    marginBottom: 8,
  },
  goalAmountInput: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "rgba(0, 2, 5, 0)",
    paddingHorizontal: 20,
    paddingVertical: 4,
    shadowColor: "rgba(0, 0, 0, 0)",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  goalAmountTextInput: {
    flex: 1,
    fontSize: 20,
    color: "#fff",
    fontWeight: "600",
    paddingVertical: 12,
    textAlign: "left",
    backgroundColor: "transparent",
  },
  addGoalButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(96, 165, 250, 0.2)",
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.3)",
  },
  addGoalText: {
    color: "#60A5FA",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  goalsContainer: {
    maxHeight: 250,
    marginBottom: 20,
  },
  goalsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 15,
  },
  goalCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  goalCardContent: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  goalAmount: {
    fontSize: 14,
    color: "#60A5FA",
    fontWeight: "500",
  },
  removeGoalButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  allocationNote: {
    fontSize: 14,
    color: "#8899A6",
    fontStyle: "italic",
    textAlign: "center",
    marginTop: 10,
    lineHeight: 20,
  },
  stepButtonsContainer: {
    flexDirection: "row",
    gap: 15,
  },
  skipButtonFullWidth: {
    width: "100%",
    backgroundColor: "rgba(255, 193, 7, 0.15)",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "rgba(255, 193, 7, 0.3)",
  },
  skipButtonText: {
    color: "#FFC107",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default ProModeSetupScreen;
