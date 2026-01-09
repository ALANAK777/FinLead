import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  Platform,
  Modal,
  KeyboardAvoidingView,
} from "react-native";
import { BlurView } from "expo-blur";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useBudgets } from "../../hooks/useBudgets";
import { useTransactions } from "../../hooks/useTransactions";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import moment from "moment";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

// --- Component for the Initial Budget Setup ---
const BudgetSetup = ({ onSave, loading }) => {
  const [amount, setAmount] = useState("");

  const handleSave = () => {
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      Alert.alert(
        "Invalid Amount",
        "Please enter a valid total budget amount."
      );
      return;
    }
    onSave(parseFloat(amount));
  };

  return (
    <View style={styles.setupContainer}>
      <Feather name="dollar-sign" size={80} color="rgba(255,255,255,0.5)" />
      <Text style={styles.setupTitle}>Set Your Monthly Budget</Text>
      <Text style={styles.setupSubtitle}>
        Enter the total amount you plan to spend this month. You can change this
        later.
      </Text>
      <TextInput
        style={styles.setupInput}
        placeholder="e.g., 25000"
        placeholderTextColor="#8899A6"
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
      />
      <TouchableOpacity
        style={styles.setupButton}
        onPress={handleSave}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.setupButtonText}>Save Budget</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

// --- Edit Budget Modal Component ---
const EditBudgetModal = ({ visible, onClose, currentAmount, onSave, loading, categoryBudgets = [] }) => {
  const [amount, setAmount] = useState(currentAmount?.toString() || "");

  useEffect(() => {
    setAmount(currentAmount?.toString() || "");
  }, [currentAmount]);

  useEffect(() => {
    // Modal visibility tracking
  }, [visible]);

  const handleSave = () => {
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      Alert.alert(
        "Invalid Amount",
        "Please enter a valid budget amount."
      );
      return;
    }
    
    const newAmount = parseFloat(amount);
    
    // Check if new amount is less than currently allocated amount
    const currentAllocated = categoryBudgets.reduce((sum, b) => sum + Number(b.amount), 0);
    
    if (newAmount < currentAllocated) {
      const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(amount);
      };
      
      Alert.alert(
        "Budget Too Low",
        `The budget amount cannot be less than the currently allocated amount (${formatCurrency(currentAllocated)}). Please enter a higher amount or adjust your category budgets first.`,
        [{ text: 'OK' }]
      );
      return;
    }
    
    onSave(newAmount);
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
    >
      <View style={styles.modalOverlay}>
        <BlurView 
          style={StyleSheet.absoluteFillObject} 
          intensity={20}
          tint="dark"
        />
        <TouchableOpacity 
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={onClose}
        >
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={(e) => e.stopPropagation()}
            style={styles.modalContainer}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Monthly Budget</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Feather name="x" size={24} color="#fff" />
                </TouchableOpacity>
              </View>
              
              <Text style={styles.modalSubtitle}>
                Update your total monthly budget amount
              </Text>
              
              <View style={styles.modalInputContainer}>
                <View style={styles.currencyContainer}>
                  <Text style={styles.currencySymbol}>₹</Text>
                </View>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g., 25000"
                  placeholderTextColor="rgba(255,255,255,0.5)"
                  keyboardType="numeric"
                  value={amount}
                  onChangeText={setAmount}
                  autoFocus={true}
                />
              </View>
              
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.modalCancelButton}
                  onPress={onClose}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.modalSaveButton}
                  onPress={handleSave}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.modalSaveText}>Update Budget</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

// --- Component for Displaying a Single Category Budget ---
const BudgetCard = ({ budget, transactions, onPress }) => {
  const spentAmount = transactions
    .filter(
      (t) =>
        t.category_id === budget.category_id &&
        t.type === "expense" &&
        moment(t.transaction_date).isSame(moment(), "month")
    )
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const progress = budget.amount > 0 ? spentAmount / budget.amount : 0;
  const remaining = budget.amount - spentAmount;
  const progressColor =
    progress > 0.8 ? "#E74C3C" : progress > 0.5 ? "#F39C12" : "#2ECC71";

  return (
    <TouchableOpacity onPress={onPress} style={styles.budgetCard}>
      <View style={styles.cardHeader}>
        <Text style={styles.categoryName}>
          {budget.categories?.name || "Category"}
        </Text>
        <Text style={styles.budgetTarget}>{formatCurrency(budget.amount)}</Text>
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
        <Text style={styles.spentText}>
          Spent: {formatCurrency(spentAmount)}
        </Text>
        <Text style={styles.remainingText}>
          Remaining: {formatCurrency(remaining)}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

// --- Main Budgets Screen Component ---
const BudgetsScreen = ({ navigation }) => {
  const {
    monthlyBudget,
    categoryBudgets,
    budgetOverages,
    unallocatedFunds,
    loading,
    setMonthlyBudgetAmount,
    getCurrentUnallocatedAmount,
    calculateMonthEndTransferAmount,
    refresh: refreshBudgets,
  } = useBudgets();
  const { transactions, refresh: refreshTransactions } = useTransactions();
  const [isSaving, setIsSaving] = useState(false);
  const [showEditBudget, setShowEditBudget] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshBudgets();
      refreshTransactions();
    }, [])
  );

  // --- FIX: Corrected and clarified all summary calculations ---
  const { allocated, totalSpent, remainingToSpend, remainingToAllocate } =
    useMemo(() => {
      const allocated = categoryBudgets.reduce(
        (sum, b) => sum + Number(b.amount),
        0
      );

      const totalSpent = transactions
        .filter(
          (t) =>
            t.type === "expense" &&
            moment(t.transaction_date).isSame(moment(), "month")
        )
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const remainingToSpend = (monthlyBudget?.total_amount || 0) - totalSpent;
      const remainingToAllocate =
        (monthlyBudget?.total_amount || 0) - allocated;

      return { allocated, totalSpent, remainingToSpend, remainingToAllocate };
    }, [categoryBudgets, monthlyBudget, transactions]);

  // Calculate month-end transfer amounts (including unspent category amounts)
  const monthEndTransferData = useMemo(() => {
    const currentMonthTransactions = transactions.filter(t => 
      moment(t.transaction_date).isSame(moment(), "month")
    );
    return calculateMonthEndTransferAmount(currentMonthTransactions);
  }, [calculateMonthEndTransferAmount, transactions]);

  const handleSaveMonthlyBudget = async (amount) => {
    setIsSaving(true);
    await setMonthlyBudgetAmount(amount);
    setIsSaving(false);
  };

  const handleEditBudget = async (amount) => {
    setIsSaving(true);
    try {
      // Calculate current allocated amount
      const currentAllocated = categoryBudgets.reduce((sum, b) => sum + Number(b.amount), 0);
      
      // Calculate new unallocated funds
      const newUnallocated = amount - currentAllocated;
      
      // Update the monthly budget with proper unallocated calculation
      const result = await setMonthlyBudgetAmount(amount, Math.max(0, newUnallocated));
      
      if (result) {
        // Refresh all budget data to ensure UI updates
        await refreshBudgets();
        await refreshTransactions();
        
        setShowEditBudget(false);
        
        // Show success message
        Alert.alert(
          'Success',
          `Monthly budget updated to ${formatCurrency(amount)}`,
          [{ text: 'OK' }]
        );
      } else {
        throw new Error('Failed to update budget');
      }
    } catch (error) {
      console.error('Error updating budget:', error);
      Alert.alert('Error', 'Failed to update budget. Please try again.');
    }
    setIsSaving(false);
  };

  if (loading) {
    return (
      <ScreenWrapper>
        <View style={styles.container}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      </ScreenWrapper>
    );
  }

  if (!monthlyBudget) {
    return (
      <ScreenWrapper>
        <View style={styles.container}>
          <BudgetSetup onSave={handleSaveMonthlyBudget} loading={isSaving} />
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.headerButton} 
            onPress={() => setShowEditBudget(true)}
          >
            <Feather name="edit-3" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Monthly Plan</Text>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() =>
              navigation.navigate("AddCategoryBudget", {
                remainingAmount: remainingToAllocate,
              })
            }
          >
            <Feather name="plus" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <ScrollView>
          {/* --- FIX: Updated Summary Box for clarity --- */}
          <View style={styles.summaryBox}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total Budget</Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(monthlyBudget.total_amount)}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Spent</Text>
              <Text style={[styles.summaryValue, { color: "#F39C12" }]}>
                {formatCurrency(totalSpent)}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Remaining</Text>
              <Text style={[styles.summaryValue, { color: "#2ECC71" }]}>
                {formatCurrency(remainingToSpend)}
              </Text>
            </View>
          </View>

          {/* Buffer Status Section */}
          <View style={styles.bufferSection}>
            <View style={styles.bufferHeader}>
              <Text style={styles.bufferTitle}>Current Unallocated Buffer</Text>
              <Text style={styles.bufferAmount}>
                {formatCurrency(getCurrentUnallocatedAmount())}
              </Text>
            </View>
            
            {monthEndTransferData.unspentAmount > 0 && (
              <View style={styles.monthEndInfo}>
                <Text style={styles.monthEndLabel}>Available for automatic transfer:</Text>
                <Text style={styles.monthEndAmount}>
                  {formatCurrency(monthEndTransferData.totalAvailable)}
                </Text>
                <Text style={styles.monthEndDetail}>
                  (includes ₹{formatCurrency(monthEndTransferData.unspentAmount)} from unspent categories)
                </Text>
                <Text style={styles.monthEndDetail}>
                  Will transfer automatically on 1st of next month if enabled in Goals screen
                </Text>
              </View>
            )}
            
            {budgetOverages && budgetOverages.length > 0 && (
              <View style={styles.overageInfo}>
                <Text style={styles.overageText}>
                  Used this month: {formatCurrency(
                    budgetOverages.reduce((sum, overage) => 
                      sum + Number(overage.from_unallocated_funds), 0
                    )
                  )}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.allocationSummary}>
            <Text style={styles.allocationText}>
              Allocated to Categories: {formatCurrency(allocated)}
            </Text>
            <Text style={styles.allocationText}>
              Unallocated: {formatCurrency(remainingToAllocate)}
            </Text>
          </View>

          <Text style={styles.listHeader}>Category Allocations</Text>
          {categoryBudgets.length > 0 ? (
            categoryBudgets.map((item) => (
              <BudgetCard
                key={item.id}
                budget={item}
                transactions={transactions}
                onPress={() =>
                  navigation.navigate("EditCategoryBudget", {
                    budget: item,
                    remainingAmount: remainingToAllocate,
                  })
                }
              />
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No categories allocated yet.</Text>
              <Text style={styles.emptySubText}>
                Tap '+' to create your first category budget!
              </Text>
            </View>
          )}
        </ScrollView>
        
        <EditBudgetModal
          visible={showEditBudget}
          onClose={() => setShowEditBudget(false)}
          currentAmount={monthlyBudget?.total_amount}
          onSave={handleEditBudget}
          loading={isSaving}
          categoryBudgets={categoryBudgets}
        />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20 },
  setupContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  setupTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 30,
  },
  setupSubtitle: {
    color: "#ccc",
    fontSize: 16,
    textAlign: "center",
    marginTop: 10,
    marginBottom: 40,
  },
  setupInput: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.1)",
    color: "#fff",
    padding: 18,
    borderRadius: 15,
    fontSize: 20,
    textAlign: "center",
  },
  setupButton: {
    backgroundColor: "#007BFF",
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
    marginTop: 20,
    width: "100%",
  },
  setupButtonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 20,
    marginTop: 10,
  },
  headerTitle: { color: "#fff", fontSize: 28, fontWeight: "bold" },
  headerButton: { padding: 10 },
  summaryBox: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  summaryItem: { alignItems: "center" },
  summaryLabel: { color: "#ccc", fontSize: 14, marginBottom: 5 },
  summaryValue: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  allocationSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 5,
    marginTop: 10,
  },
  allocationText: {
    color: "#ccc",
    fontSize: 12,
  },
  listHeader: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    marginTop: 20,
  },
  budgetCard: {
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
  categoryName: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  budgetTarget: { color: "#ccc", fontSize: 16 },
  progressBarBackground: {
    height: 10,
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: 10,
  },
  progressBarForeground: { height: "100%", borderRadius: 5 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between" },
  spentText: { color: "#fff", fontSize: 14 },
  remainingText: { color: "#ccc", fontSize: 14 },
  emptyContainer: {
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  emptySubText: {
    color: "#8899A6",
    fontSize: 14,
    marginTop: 5,
    textAlign: "center",
  },
  bufferSection: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 15,
    padding: 15,
    marginBottom: 20,
  },
  bufferHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  bufferTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  bufferAmount: {
    color: "#2ECC71",
    fontSize: 18,
    fontWeight: "bold",
  },
  monthEndInfo: {
    backgroundColor: "rgba(46, 204, 113, 0.1)",
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
  },
  monthEndLabel: {
    color: "#8899A6",
    fontSize: 14,
    marginBottom: 5,
  },
  monthEndAmount: {
    color: "#2ECC71",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 3,
  },
  monthEndDetail: {
    color: "#8899A6",
    fontSize: 12,
    fontStyle: "italic",
  },
  overageInfo: {
    backgroundColor: "rgba(255, 107, 107, 0.1)",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  overageText: {
    color: "#FF6B6B",
    fontSize: 14,
    textAlign: "center",
  },
  transferButton: {
    backgroundColor: "#3498DB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderRadius: 8,
  },
  transferButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    paddingHorizontal: 20,
  },
  modalContainer: {
    width: "100%",
    maxWidth: 380,
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    backgroundColor: "rgba(30, 30, 30, 0.95)",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  closeButton: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  modalSubtitle: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 15,
    marginBottom: 24,
    textAlign: "center",
    lineHeight: 20,
  },
  modalInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    overflow: "hidden",
  },
  currencyContainer: {
    paddingHorizontal: 16,
    paddingVertical: 18,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRightWidth: 1,
    borderRightColor: "rgba(255, 255, 255, 0.1)",
  },
  currencySymbol: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  modalInput: {
    flex: 1,
    color: "#fff",
    padding: 18,
    fontSize: 18,
    fontWeight: "500",
    textAlign: "left",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    marginRight: 6,
  },
  modalCancelText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 16,
    fontWeight: "600",
  },
  modalSaveButton: {
    flex: 1,
    backgroundColor: "rgba(52, 152, 219, 0.9)",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(52, 152, 219, 0.3)",
    shadowColor: "#3498DB",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginLeft: 6,
  },
  modalSaveText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});

export default BudgetsScreen;
