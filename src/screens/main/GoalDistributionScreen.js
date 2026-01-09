import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useGoalDistribution } from "../../hooks/useGoalDistribution";
import ScreenWrapper from "../../components/layout/ScreenWrapper";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
  }).format(amount);
};

const GoalDistributionScreen = ({ navigation }) => {
  const {
    goalDistributions,
    loading,
    totalPercentage,
    isValidDistribution,
    setMultipleDistributions,
    resetToEqualDistribution,
    clearDistributions,
  } = useGoalDistribution();

  const [localDistributions, setLocalDistributions] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (goalDistributions.length > 0) {
      setLocalDistributions(
        goalDistributions.map(goal => ({
          goalId: goal.goal_id,
          title: goal.title,
          targetAmount: goal.target_amount,
          currentAmount: goal.current_amount,
          percentage: goal.distribution_percentage || 0,
        }))
      );
    }
  }, [goalDistributions]);

  const updatePercentage = (goalId, value) => {
    const numValue = parseFloat(value) || 0;
    setLocalDistributions(prev =>
      prev.map(goal =>
        goal.goalId === goalId
          ? { ...goal, percentage: Math.min(Math.max(numValue, 0), 100) }
          : goal
      )
    );
  };

  const handleSave = async () => {
    const totalLocal = localDistributions.reduce((sum, goal) => sum + goal.percentage, 0);
    
    if (Math.abs(totalLocal - 100) > 0.01) {
      Alert.alert("Invalid Distribution", "Percentages must add up to 100%");
      return;
    }

    setSaving(true);
    try {
      const distributions = localDistributions.map(goal => ({
        goalId: goal.goalId,
        percentage: goal.percentage,
      }));

      const success = await setMultipleDistributions(distributions);
      
      if (success) {
        Alert.alert("Success", "Goal distribution updated successfully", [
          { text: "OK", onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert("Error", "Failed to update goal distribution");
      }
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to update goal distribution");
    } finally {
      setSaving(false);
    }
  };

  const handleEqualDistribution = () => {
    const equalPercentage = 100 / localDistributions.length;
    setLocalDistributions(prev =>
      prev.map(goal => ({ ...goal, percentage: equalPercentage }))
    );
  };

  const handleClearDistributions = async () => {
    Alert.alert(
      "Clear Distributions",
      "This will use equal distribution for future transfers. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            const success = await clearDistributions();
            if (success) {
              navigation.goBack();
            }
          },
        },
      ]
    );
  };

  const localTotal = localDistributions.reduce((sum, goal) => sum + goal.percentage, 0);
  const isLocalValid = Math.abs(localTotal - 100) < 0.01;

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenWrapper>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        </ScreenWrapper>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScreenWrapper>
          <View style={styles.content}>
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <Feather name="chevron-left" size={28} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Goal Distribution</Text>
              <TouchableOpacity onPress={handleSave} disabled={!isLocalValid || saving}>
                {saving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={[styles.saveButton, !isLocalValid && styles.saveButtonDisabled]}>
                    Save
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Info Section */}
            <View style={styles.infoSection}>
              <Text style={styles.infoTitle}>Distribute Buffer Transfers</Text>
              <Text style={styles.infoText}>
                Set how your unallocated buffer funds should be distributed among your goals at month-end.
              </Text>
            </View>

            {/* Total Percentage Indicator */}
            <View style={[
              styles.totalSection,
              isLocalValid ? styles.totalValid : styles.totalInvalid
            ]}>
              <Text style={styles.totalLabel}>Total Distribution</Text>
              <Text style={styles.totalValue}>{localTotal.toFixed(1)}%</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
              {/* Goal Distribution Items */}
              {localDistributions.map((goal) => (
                <View key={goal.goalId} style={styles.goalItem}>
                  <View style={styles.goalInfo}>
                    <Text style={styles.goalTitle}>{goal.title}</Text>
                    <Text style={styles.goalProgress}>
                      {formatCurrency(goal.currentAmount)} of {formatCurrency(goal.targetAmount)}
                    </Text>
                  </View>
                  
                  <View style={styles.percentageContainer}>
                    <TextInput
                      style={styles.percentageInput}
                      value={goal.percentage.toString()}
                      onChangeText={(value) => updatePercentage(goal.goalId, value)}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor="#8899A6"
                      maxLength={5}
                    />
                    <Text style={styles.percentageSymbol}>%</Text>
                  </View>
                </View>
              ))}

              {/* Quick Actions */}
              <View style={styles.actionsSection}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={handleEqualDistribution}
                >
                  <Feather name="pie-chart" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Equal Distribution</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, styles.clearButton]}
                  onPress={handleClearDistributions}
                >
                  <Feather name="x-circle" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Clear All</Text>
                </TouchableOpacity>
              </View>

              {/* Help Section */}
              <View style={styles.helpSection}>
                <Text style={styles.helpTitle}>How it works:</Text>
                <Text style={styles.helpText}>
                  • Set percentages for each goal (must total 100%)
                </Text>
                <Text style={styles.helpText}>
                  • At month-end, unallocated buffer funds are automatically distributed
                </Text>
                <Text style={styles.helpText}>
                  • If no percentages are set, funds are distributed equally
                </Text>
                <Text style={styles.helpText}>
                  • Funds won't exceed individual goal targets
                </Text>
              </View>
            </ScrollView>
          </View>
        </ScreenWrapper>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0F1419",
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  scrollView: {
    flex: 1,
    marginBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingVertical: 10,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  saveButton: {
    color: "#2ECC71",
    fontSize: 16,
    fontWeight: "600",
  },
  saveButtonDisabled: {
    color: "#8899A6",
  },
  infoSection: {
    backgroundColor: "rgba(52, 152, 219, 0.1)",
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
  },
  infoTitle: {
    color: "#3498DB",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
  },
  infoText: {
    color: "#8899A6",
    fontSize: 14,
    lineHeight: 20,
  },
  totalSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
  },
  totalValid: {
    backgroundColor: "rgba(46, 204, 113, 0.1)",
    borderColor: "#2ECC71",
    borderWidth: 1,
  },
  totalInvalid: {
    backgroundColor: "rgba(231, 76, 60, 0.1)",
    borderColor: "#E74C3C",
    borderWidth: 1,
  },
  totalLabel: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  totalValue: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  goalItem: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  goalInfo: {
    flex: 1,
  },
  goalTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 5,
  },
  goalProgress: {
    color: "#8899A6",
    fontSize: 14,
  },
  percentageContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  percentageInput: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "right",
    minWidth: 50,
    paddingVertical: 8,
  },
  percentageSymbol: {
    color: "#8899A6",
    fontSize: 16,
    marginLeft: 5,
  },
  actionsSection: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 24,
    paddingHorizontal: 4,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(52, 152, 219, 0.2)",
    borderColor: "#3498DB",
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
  },
  clearButton: {
    backgroundColor: "rgba(231, 76, 60, 0.2)",
    borderColor: "#E74C3C",
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  helpSection: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  helpTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 10,
  },
  helpText: {
    color: "#8899A6",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 5,
  },
});

export default GoalDistributionScreen;