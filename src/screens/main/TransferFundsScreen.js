import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useGoals } from "../../hooks/useGoals";
import ScreenWrapper from "../../components/layout/ScreenWrapper";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
};

const GoalSelector = ({
  goals,
  selectedGoal,
  onSelectGoal,
  title,
  excludeGoalId,
}) => {
  const availableGoals = goals.filter(
    (goal) => !goal.is_achieved && goal.id !== excludeGoalId
  );

  return (
    <View style={styles.selectorContainer}>
      <Text style={styles.selectorTitle}>{title}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.goalsList}
      >
        {availableGoals.map((goal) => (
          <TouchableOpacity
            key={goal.id}
            style={[
              styles.goalCard,
              selectedGoal?.id === goal.id && styles.selectedGoalCard,
            ]}
            onPress={() => onSelectGoal(goal)}
          >
            <View style={styles.goalCardHeader}>
              <Text
                style={[
                  styles.goalCardTitle,
                  selectedGoal?.id === goal.id && styles.selectedGoalCardTitle,
                ]}
              >
                {goal.title}
              </Text>
              {selectedGoal?.id === goal.id && (
                <MaterialIcons name="check-circle" size={20} color="#007BFF" />
              )}
            </View>
            <Text
              style={[
                styles.goalCardAmount,
                selectedGoal?.id === goal.id && styles.selectedGoalCardAmount,
              ]}
            >
              {formatCurrency(goal.current_amount)}
            </Text>
            <Text style={styles.goalCardTarget}>
              of {formatCurrency(goal.target_amount)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {availableGoals.length === 0 && (
        <Text style={styles.noGoalsText}>No available goals</Text>
      )}
    </View>
  );
};

const TransferFundsScreen = ({ navigation }) => {
  const { goals, transferFunds, loading } = useGoals();
  const [sourceGoal, setSourceGoal] = useState(null);
  const [destinationGoal, setDestinationGoal] = useState(null);
  const [transferAmount, setTransferAmount] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);

  const activeGoals = goals.filter(
    (goal) => !goal.is_achieved && goal.current_amount > 0
  );

  const handleTransfer = async () => {
    // Validation
    if (!sourceGoal || !destinationGoal) {
      Alert.alert(
        "Selection Required",
        "Please select both source and destination goals."
      );
      return;
    }

    if (!transferAmount.trim() || isNaN(parseFloat(transferAmount))) {
      Alert.alert("Invalid Amount", "Please enter a valid transfer amount.");
      return;
    }

    const amount = parseFloat(transferAmount);
    if (amount <= 0) {
      Alert.alert(
        "Invalid Amount",
        "Transfer amount must be greater than zero."
      );
      return;
    }

    if (amount > sourceGoal.current_amount) {
      Alert.alert(
        "Insufficient Funds",
        `You can only transfer up to ${formatCurrency(
          sourceGoal.current_amount
        )} from ${sourceGoal.title}.`
      );
      return;
    }

    // Check if transfer would exceed destination goal's target
    const remainingNeeded =
      destinationGoal.target_amount - destinationGoal.current_amount;
    if (amount > remainingNeeded) {
      Alert.alert(
        "Amount Exceeds Goal Target",
        `${destinationGoal.title} only needs ${formatCurrency(
          remainingNeeded
        )} more to reach its target of ${formatCurrency(
          destinationGoal.target_amount
        )}.\n\nWould you like to transfer ${formatCurrency(
          remainingNeeded
        )} instead?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Transfer Maximum",
            onPress: () => {
              setTransferAmount(remainingNeeded.toString());
              return;
            },
          },
        ]
      );
      return;
    }

    if (sourceGoal.id === destinationGoal.id) {
      Alert.alert(
        "Invalid Transfer",
        "Cannot transfer funds to the same goal."
      );
      return;
    }

    // Confirm transfer
    Alert.alert(
      "Confirm Transfer",
      `Transfer ${formatCurrency(amount)} from "${sourceGoal.title}" to "${
        destinationGoal.title
      }"?\n\nAfter transfer:\n• ${sourceGoal.title}: ${formatCurrency(
        sourceGoal.current_amount - amount
      )}\n• ${destinationGoal.title}: ${formatCurrency(
        destinationGoal.current_amount + amount
      )}`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Transfer",
          style: "default",
          onPress: performTransfer,
        },
      ]
    );
  };

  const performTransfer = async () => {
    setIsTransferring(true);

    const amount = parseFloat(transferAmount);

    try {
      const success = await transferFunds(
        sourceGoal.id,
        destinationGoal.id,
        amount
      );

      if (success) {
        Alert.alert(
          "Transfer Successful",
          `${formatCurrency(amount)} has been transferred from "${
            sourceGoal.title
          }" to "${destinationGoal.title}".`,
          [
            {
              text: "OK",
              onPress: () => {
                // Reset form and go back
                setSourceGoal(null);
                setDestinationGoal(null);
                setTransferAmount("");
                navigation.goBack();
              },
            },
          ]
        );
      } else {
        Alert.alert(
          "Transfer Failed",
          "Could not complete the transfer. Please try again."
        );
      }
    } catch (error) {
      console.error("Transfer error:", error);
      Alert.alert(
        "Transfer Failed",
        error.message || "Could not complete the transfer. Please try again."
      );
    }

    setIsTransferring(false);
  };

  const getMaxTransferAmount = () => {
    if (!sourceGoal || !destinationGoal) return 0;

    const sourceAvailable = sourceGoal.current_amount;
    const destinationNeeded =
      destinationGoal.target_amount - destinationGoal.current_amount;

    // Return the smaller of what's available in source or what's needed in destination
    return Math.min(sourceAvailable, destinationNeeded);
  };

  const getTransferLimitReason = () => {
    if (!sourceGoal || !destinationGoal) return "";

    const sourceAvailable = sourceGoal.current_amount;
    const destinationNeeded =
      destinationGoal.target_amount - destinationGoal.current_amount;

    if (sourceAvailable < destinationNeeded) {
      return `Limited by source goal balance`;
    } else if (destinationNeeded < sourceAvailable) {
      return `Limited by destination goal target`;
    } else {
      return `Perfect match - can transfer all`;
    }
  };

  const handleQuickAmountSelect = (percentage) => {
    if (sourceGoal) {
      const amount = ((sourceGoal.current_amount * percentage) / 100).toFixed(
        2
      );
      setTransferAmount(amount.toString());
    }
  };

  if (loading) {
    return (
      <ScreenWrapper>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007BFF" />
          <Text style={styles.loadingText}>Loading goals...</Text>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Feather name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Transfer Funds</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* Transfer Description */}
            <View style={styles.descriptionContainer}>
              <Feather name="info" size={20} color="#007BFF" />
              <Text style={styles.descriptionText}>
                Transfer funds between your active goals. This helps you
                reallocate savings when priorities change.
              </Text>
            </View>

            {/* Source Goal Selection */}
            <GoalSelector
              goals={activeGoals}
              selectedGoal={sourceGoal}
              onSelectGoal={setSourceGoal}
              title="From (Source Goal)"
              excludeGoalId={destinationGoal?.id}
            />

            {/* Transfer Arrow */}
            {sourceGoal && (
              <View style={styles.transferArrow}>
                <Feather name="arrow-down" size={24} color="#007BFF" />
              </View>
            )}

            {/* Destination Goal Selection */}
            {sourceGoal && (
              <GoalSelector
                goals={goals}
                selectedGoal={destinationGoal}
                onSelectGoal={setDestinationGoal}
                title="To (Destination Goal)"
                excludeGoalId={sourceGoal.id}
              />
            )}

            {/* Amount Input */}
            {sourceGoal && destinationGoal && (
              <View style={styles.amountContainer}>
                <Text style={styles.amountTitle}>Transfer Amount</Text>

                {/* Quick Amount Buttons */}
                <View style={styles.quickAmountRow}>
                  <Text style={styles.quickAmountLabel}>Quick Select:</Text>
                  <TouchableOpacity
                    style={styles.quickAmountButton}
                    onPress={() => handleQuickAmountSelect(25)}
                  >
                    <Text style={styles.quickAmountText}>25%</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.quickAmountButton}
                    onPress={() => handleQuickAmountSelect(50)}
                  >
                    <Text style={styles.quickAmountText}>50%</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.quickAmountButton}
                    onPress={() => handleQuickAmountSelect(100)}
                  >
                    <Text style={styles.quickAmountText}>All</Text>
                  </TouchableOpacity>
                </View>

                <TextInput
                  style={styles.amountInput}
                  placeholder="Enter amount"
                  placeholderTextColor="#8899A6"
                  value={transferAmount}
                  onChangeText={setTransferAmount}
                  keyboardType="numeric"
                />

                <Text style={styles.maxAmountText}>
                  Maximum: {formatCurrency(getMaxTransferAmount())}
                </Text>
                <Text style={styles.limitReasonText}>
                  {getTransferLimitReason()}
                </Text>

                {destinationGoal && (
                  <Text style={styles.goalStatusText}>
                    {destinationGoal.title} needs{" "}
                    {formatCurrency(
                      destinationGoal.target_amount -
                        destinationGoal.current_amount
                    )}{" "}
                    more to reach target
                  </Text>
                )}
              </View>
            )}

            {/* Transfer Button */}
            {sourceGoal && destinationGoal && transferAmount && (
              <TouchableOpacity
                style={[
                  styles.transferButton,
                  isTransferring && styles.transferButtonDisabled,
                ]}
                onPress={handleTransfer}
                disabled={isTransferring}
              >
                {isTransferring ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Feather name="arrow-right" size={20} color="#fff" />
                    <Text style={styles.transferButtonText}>
                      Transfer{" "}
                      {transferAmount
                        ? formatCurrency(parseFloat(transferAmount) || 0)
                        : "Funds"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {/* No Goals Message */}
            {activeGoals.length === 0 && (
              <View style={styles.emptyContainer}>
                <Feather name="target" size={48} color="#8899A6" />
                <Text style={styles.emptyTitle}>No Active Goals Available</Text>
                <Text style={styles.emptyDescription}>
                  You need at least one goal with funds to transfer money
                  between goals.
                </Text>
              </View>
            )}

            {/* Single Goal Message */}
            {activeGoals.length === 1 && (
              <View style={styles.emptyContainer}>
                <Feather name="target" size={48} color="#8899A6" />
                <Text style={styles.emptyTitle}>Need More Goals</Text>
                <Text style={styles.emptyDescription}>
                  You need at least two active goals to transfer funds between
                  them.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#fff",
    fontSize: 16,
    marginTop: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 20,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  descriptionContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(0, 123, 255, 0.1)",
    padding: 15,
    borderRadius: 12,
    marginBottom: 25,
    alignItems: "center",
  },
  descriptionText: {
    color: "#fff",
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 10,
    flex: 1,
  },
  selectorContainer: {
    marginBottom: 20,
  },
  selectorTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  goalsList: {
    paddingVertical: 5,
  },
  goalCard: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 15,
    marginRight: 12,
    minWidth: 160,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  selectedGoalCard: {
    borderColor: "#007BFF",
    backgroundColor: "rgba(0, 123, 255, 0.1)",
  },
  goalCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  goalCardTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  selectedGoalCardTitle: {
    color: "#007BFF",
  },
  goalCardAmount: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  selectedGoalCardAmount: {
    color: "#007BFF",
  },
  goalCardTarget: {
    color: "#8899A6",
    fontSize: 12,
  },
  noGoalsText: {
    color: "#8899A6",
    fontSize: 14,
    textAlign: "center",
    fontStyle: "italic",
  },
  transferArrow: {
    alignItems: "center",
    marginVertical: 15,
  },
  amountContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  amountTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 15,
  },
  quickAmountRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  quickAmountLabel: {
    color: "#8899A6",
    fontSize: 14,
    marginRight: 10,
  },
  quickAmountButton: {
    backgroundColor: "rgba(0, 123, 255, 0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
  },
  quickAmountText: {
    color: "#007BFF",
    fontSize: 12,
    fontWeight: "600",
  },
  amountInput: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 10,
    padding: 15,
    color: "#fff",
    fontSize: 18,
    textAlign: "center",
    marginBottom: 10,
  },
  maxAmountText: {
    color: "#8899A6",
    fontSize: 12,
    textAlign: "center",
  },
  limitReasonText: {
    color: "#007BFF",
    fontSize: 11,
    textAlign: "center",
    fontStyle: "italic",
    marginTop: 2,
  },
  goalStatusText: {
    color: "#FFA500",
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
    paddingHorizontal: 10,
  },
  transferButton: {
    backgroundColor: "#007BFF",
    borderRadius: 12,
    padding: 18,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
  },
  transferButtonDisabled: {
    opacity: 0.6,
  },
  transferButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 10,
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 15,
    marginBottom: 8,
  },
  emptyDescription: {
    color: "#8899A6",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 20,
  },
});

export default TransferFundsScreen;
