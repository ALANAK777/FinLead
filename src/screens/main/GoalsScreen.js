import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useGoals } from "../../hooks/useGoals";
import { useGoalDistribution } from "../../hooks/useGoalDistribution";
import { AutomatedTransferService } from "../../services/AutomatedTransferService";
import { useAuth } from "../../contexts/AuthContext";
import { useFocusEffect } from "@react-navigation/native";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import GoalDatePicker from "../../components/common/GoalDatePicker";
import moment from "moment";

// Enable LayoutAnimation on Android
if (Platform.OS === "android") {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
};

const GoalCard = ({ goal, onPress, onAddFunds }) => {
  const progress =
    goal.target_amount > 0 ? goal.current_amount / goal.target_amount : 0;
  const progressColor =
    progress >= 1 ? "#2ECC71" : progress > 0.6 ? "#3498DB" : "#F39C12";
  const daysLeft = goal.target_date
    ? moment(goal.target_date).diff(moment(), "days")
    : null;

  return (
    <TouchableOpacity style={styles.goalCard} onPress={() => onPress(goal)}>
      <View style={styles.cardHeader}>
        <Text style={styles.goalTitle}>{goal.title}</Text>
        <View style={styles.cardHeaderRight}>
          {goal.is_achieved && (
            <View style={styles.achievedBadge}>
              <MaterialIcons name="check-circle" size={16} color="#fff" />
              <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>
                Completed
              </Text>
            </View>
          )}
          {daysLeft !== null && daysLeft >= 0 && !goal.is_achieved && (
            <Text style={styles.daysLeft}>{daysLeft} days left</Text>
          )}
          <Feather name="chevron-right" size={20} color="#8899A6" />
        </View>
      </View>
      <View style={styles.progressBarBackground}>
        <View
          style={[
            styles.progressBarForeground,
            {
              width: `${Math.min(progress * 100, 100)}%`,
              backgroundColor: progressColor,
            },
          ]}
        />
      </View>
      <View style={styles.cardFooter}>
        <Text style={styles.currentAmount}>
          {formatCurrency(goal.current_amount)}
        </Text>
        <Text style={styles.targetAmount}>
          of {formatCurrency(goal.target_amount)}
        </Text>
      </View>
      {!goal.is_achieved && (
        <TouchableOpacity
          style={styles.addContributionButton}
          onPress={() => onAddFunds && onAddFunds(goal)}
        >
          <Feather name="plus" size={16} color="#fff" />
          <Text style={styles.addContributionText}>Add Funds</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const QuickAddGoal = ({ onAddGoal, isVisible, onToggle }) => {
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !targetAmount.trim()) {
      Alert.alert(
        "Missing Information",
        "Please enter both goal title and target amount."
      );
      return;
    }

    if (isNaN(parseFloat(targetAmount)) || parseFloat(targetAmount) <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid target amount.");
      return;
    }

    setIsSubmitting(true);
    const success = await onAddGoal({
      title: title.trim(),
      target_amount: parseFloat(targetAmount),
      current_amount: 0,
      target_date: targetDate || null,
    });

    if (success) {
      setTitle("");
      setTargetAmount("");
      setTargetDate("");
      onToggle(); // Close the form
    }
    setIsSubmitting(false);
  };

  const handleCancel = () => {
    setTitle("");
    setTargetAmount("");
    setTargetDate("");
    onToggle();
  };

  if (!isVisible) return null;

  return (
    <View style={styles.quickAddContainer}>
      <View style={styles.quickAddHeader}>
        <Text style={styles.quickAddTitle}>Quick Add Goal</Text>
        <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
          <Feather name="x" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.quickAddInput}
        placeholder="Goal title (e.g., New Laptop)"
        placeholderTextColor="#778"
        value={title}
        onChangeText={setTitle}
        returnKeyType="next"
      />

      <TextInput
        style={styles.quickAddInput}
        placeholder="Target amount (e.g., 50000)"
        placeholderTextColor="#778"
        keyboardType="numeric"
        value={targetAmount}
        onChangeText={setTargetAmount}
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
      />

      <View style={styles.datePickerContainer}>
        <Text style={styles.datePickerLabel}>Target Date</Text>
        <GoalDatePicker
          value={targetDate}
          onDateChange={setTargetDate}
          placeholder="When do you want to achieve this?"
          style={styles.goalDatePickerStyle}
        />
      </View>

      <View style={styles.quickAddActions}>
        <TouchableOpacity
          style={styles.quickAddButton}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Feather name="check" size={16} color="#fff" />
              <Text style={styles.quickAddButtonText}>Add Goal</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const GoalsScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { goals, loading, addGoal, refresh: refreshGoals } = useGoals();
  const { goalDistributions, hasDistributionsSet } = useGoalDistribution();
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [automatedTransferEnabled, setAutomatedTransferEnabled] =
    useState(false);

  // Refresh goals when screen comes into focus (e.g., after transfer from BudgetsScreen)
  useFocusEffect(
    React.useCallback(() => {
      refreshGoals();
    }, [refreshGoals])
  );

  // Check automated transfer status
  React.useEffect(() => {
    const checkAutomatedStatus = async () => {
      if (user) {
        const settings =
          await AutomatedTransferService.getAutomatedTransferSettings(user.id);
        setAutomatedTransferEnabled(settings?.is_enabled || false);
      }
    };
    checkAutomatedStatus();
  }, [user]);

  const handleToggleQuickAdd = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowQuickAdd(!showQuickAdd);
  };

  const handleAddGoal = async (goalData) => {
    const result = await addGoal(goalData);
    if (result) {
      return true;
    } else {
      Alert.alert("Error", "Could not create goal. Please try again.");
      return false;
    }
  };

  const handleGoalPress = (goal) => {
    navigation.navigate("GoalTracking", { goalId: goal.id });
  };

  const handleAddFunds = (goal) => {
    // Navigate to transfer funds screen
    navigation.navigate("TransferFunds");
  };

  const handleSetupDistribution = () => {
    navigation.navigate("GoalDistribution");
  };

  const handleTransferFunds = () => {
    navigation.navigate("TransferFunds");
  };

  const toggleAutomatedTransfers = async () => {
    const newStatus = !automatedTransferEnabled;
    const success = await AutomatedTransferService.setAutomatedTransferEnabled(
      user.id,
      newStatus
    );

    if (success) {
      setAutomatedTransferEnabled(newStatus);
      Alert.alert(
        "Success",
        `Automated transfers ${newStatus ? "enabled" : "disabled"} successfully`
      );
    } else {
      Alert.alert("Error", "Failed to update automated transfer settings");
    }
  };

  const activeGoals = goals.filter((goal) => !goal.is_achieved);
  const completedGoals = goals.filter((goal) => goal.is_achieved);

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Goals</Text>
          <TouchableOpacity
            style={[styles.addButton, showQuickAdd && styles.addButtonActive]}
            onPress={handleToggleQuickAdd}
          >
            <Feather
              name={showQuickAdd ? "minus" : "plus"}
              size={24}
              color="#fff"
            />
            <Text style={styles.addButtonText}>
              {showQuickAdd ? "Cancel" : "New"}
            </Text>
          </TouchableOpacity>
        </View>

        <QuickAddGoal
          onAddGoal={handleAddGoal}
          isVisible={showQuickAdd}
          onToggle={handleToggleQuickAdd}
        />

        {/* Goal Management Controls */}
        {activeGoals.length > 0 && (
          <View style={styles.managementSection}>
            <Text style={styles.managementTitle}>Goal Management</Text>

            {/* Automated Transfer Toggle */}
            <TouchableOpacity
              style={styles.managementRow}
              onPress={toggleAutomatedTransfers}
            >
              <View style={styles.managementRowContent}>
                <Feather name="calendar" size={20} color="#3b82f6" />
                <View style={styles.managementTextContainer}>
                  <Text style={styles.managementLabel}>
                    Automated Monthly Transfer
                  </Text>
                  <Text style={styles.managementDescription}>
                    {automatedTransferEnabled
                      ? "Transfers enabled on 1st of each month"
                      : "Enable automatic month-end transfers"}
                  </Text>
                </View>
                <View
                  style={[
                    styles.toggleSwitch,
                    automatedTransferEnabled && styles.toggleSwitchActive,
                  ]}
                >
                  <View
                    style={[
                      styles.toggleThumb,
                      automatedTransferEnabled && styles.toggleThumbActive,
                    ]}
                  />
                </View>
              </View>
            </TouchableOpacity>

            {/* Distribution Setup */}
            {activeGoals.length > 1 && (
              <TouchableOpacity
                style={styles.managementRow}
                onPress={handleSetupDistribution}
              >
                <View style={styles.managementRowContent}>
                  <Feather name="pie-chart" size={20} color="#3b82f6" />
                  <View style={styles.managementTextContainer}>
                    <Text style={styles.managementLabel}>
                      Distribution Setup
                    </Text>
                    <Text style={styles.managementDescription}>
                      {hasDistributionsSet
                        ? "Manage goal percentages"
                        : "Set percentage allocation for multiple goals"}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={20} color="#9ca3af" />
                </View>
              </TouchableOpacity>
            )}

            {/* Fund Transfer */}
            {activeGoals.filter((g) => g.current_amount > 0).length >= 1 &&
              activeGoals.length > 1 && (
                <TouchableOpacity
                  style={styles.managementRow}
                  onPress={handleTransferFunds}
                >
                  <View style={styles.managementRowContent}>
                    <Feather
                      name="arrow-right-circle"
                      size={20}
                      color="#10b981"
                    />
                    <View style={styles.managementTextContainer}>
                      <Text style={styles.managementLabel}>Transfer Funds</Text>
                      <Text style={styles.managementDescription}>
                        Move money between your goals when priorities change
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={20} color="#9ca3af" />
                  </View>
                </TouchableOpacity>
              )}
          </View>
        )}

        {loading ? (
          <ActivityIndicator size="large" color="#fff" style={{ flex: 1 }} />
        ) : (
          <FlatList
            data={goals}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <GoalCard
                goal={item}
                onPress={handleGoalPress}
                onAddFunds={handleAddFunds}
              />
            )}
            contentContainerStyle={{ paddingBottom: 20 }}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No goals set yet.</Text>
                <Text style={styles.emptySubText}>
                  Tap 'New' to create a savings goal!
                </Text>
              </View>
            }
          />
        )}
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 20,
    marginTop: 10,
  },
  headerTitle: { color: "#fff", fontSize: 28, fontWeight: "bold" },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#007BFF",
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  addButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 5,
  },
  addButtonActive: {
    backgroundColor: "#dc3545", // Red color when active/cancel mode
  },
  quickAddContainer: {
    backgroundColor: "rgba(255,255,255,0.05)",
    marginBottom: 15,
    borderRadius: 15,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  quickAddHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  quickAddTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  cancelButton: {
    padding: 5,
  },
  quickAddInput: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 10,
    padding: 15,
    color: "#fff",
    fontSize: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  datePickerContainer: {
    marginBottom: 12,
  },
  datePickerLabel: {
    color: "#ccc",
    fontSize: 14,
    marginBottom: 8,
    fontWeight: "500",
  },
  goalDatePickerStyle: {
    marginTop: 0,
  },
  quickAddActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 5,
  },
  quickAddButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#28a745",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    minWidth: 110,
    justifyContent: "center",
  },
  quickAddButtonText: {
    color: "#fff",
    fontWeight: "600",
    marginLeft: 8,
  },
  goalCard: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  cardHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  goalTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  achievedBadge: {
    backgroundColor: "#2ECC71",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  daysLeft: { color: "#ccc", fontSize: 12 },
  progressBarBackground: {
    height: 10,
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: 10,
  },
  progressBarForeground: { height: "100%", borderRadius: 5 },
  cardFooter: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 15,
  },
  currentAmount: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  targetAmount: {
    color: "#ccc",
    fontSize: 14,
    marginLeft: 8,
    paddingBottom: 2,
  },
  addContributionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 15,
    alignSelf: "flex-start",
  },
  addContributionText: { color: "#fff", marginLeft: 8, fontWeight: "600" },
  emptyContainer: { alignItems: "center", marginTop: 80 },
  emptyText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  emptySubText: { color: "#8899A6", fontSize: 14, marginTop: 5 },

  // Management Section Styles
  managementSection: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 15,
    marginBottom: 15,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  managementTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 15,
  },
  managementRow: {
    marginBottom: 15,
  },
  managementRowContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  managementTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  managementLabel: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 2,
  },
  managementDescription: {
    color: "#9ca3af",
    fontSize: 12,
    lineHeight: 16,
  },
  toggleSwitch: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    padding: 2,
  },
  toggleSwitchActive: {
    backgroundColor: "#3b82f6",
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#fff",
    transform: [{ translateX: 0 }],
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },
});

export default GoalsScreen;
