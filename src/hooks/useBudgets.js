import { useState, useEffect, useCallback } from "react";
import { supabase } from "../config/supabase";
import { useAuth } from "../contexts/AuthContext";
import moment from "moment";

/**
 * An advanced hook for managing a comprehensive monthly budgeting system.
 * It handles the overall monthly budget, individual category budgets, and unallocated funds.
 */
export const useBudgets = () => {
  const { user } = useAuth();
  const [monthlyBudget, setMonthlyBudget] = useState(null);
  const [categoryBudgets, setCategoryBudgets] = useState([]);
  const [unallocatedFunds, setUnallocatedFunds] = useState(0);
  const [budgetOverages, setBudgetOverages] = useState([]);
  const [loading, setLoading] = useState(true);

  const currentMonth = moment().startOf("month").format("YYYY-MM-DD");

  const fetchBudgets = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const { data: monthlyData, error: monthlyError } = await supabase
      .from("monthly_budgets")
      .select("*")
      .eq("user_id", user.id)
      .eq("month", currentMonth)
      .single();

    if (monthlyError && monthlyError.code !== "PGRST116") {
      console.error("Error fetching monthly budget:", monthlyError.message);
    } else {
      setMonthlyBudget(monthlyData);
      setUnallocatedFunds(monthlyData?.unallocated_funds || 0);
    }

    const { data: categoryData, error: categoryError } = await supabase
      .from("budgets")
      .select("*, categories(*)")
      .eq("user_id", user.id)
      .gte("start_date", currentMonth);

    if (categoryError) {
      console.error("Error fetching category budgets:", categoryError.message);
    } else {
      setCategoryBudgets(categoryData);
    }

    // Fetch budget overages for current month
    const { data: overageData, error: overageError } = await supabase
      .from("budget_overages")
      .select("*")
      .eq("user_id", user.id)
      .eq("month", currentMonth);

    if (overageError) {
      console.error("Error fetching budget overages:", overageError.message);
    } else {
      setBudgetOverages(overageData || []);
    }

    setLoading(false);
  }, [user, currentMonth]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  const setMonthlyBudgetAmount = async (
    totalAmount,
    providedUnallocated = null
  ) => {
    if (!user) return null;

    try {
      // If unallocated amount is not provided, calculate it
      let unallocatedAmount = providedUnallocated;

      if (providedUnallocated === null) {
        // Calculate currently allocated amount from category budgets
        const currentAllocated = categoryBudgets.reduce(
          (sum, b) => sum + Number(b.amount),
          0
        );
        unallocatedAmount = Math.max(0, totalAmount - currentAllocated);
      }

      const { data, error } = await supabase
        .from("monthly_budgets")
        .upsert(
          {
            user_id: user.id,
            month: currentMonth,
            total_amount: totalAmount,
            unallocated_funds: unallocatedAmount,
          },
          { onConflict: "user_id, month" }
        )
        .select()
        .single();

      if (error) {
        console.error("Error setting monthly budget:", error.message);
        return null;
      }

      // Update local state immediately
      setMonthlyBudget(data);
      setUnallocatedFunds(data.unallocated_funds || 0);

      return data;
    } catch (error) {
      console.error("Error in setMonthlyBudgetAmount:", error.message);
      return null;
    }
  };

  const addCategoryBudget = async (budgetData) => {
    if (!user) return null;
    try {
      const { data, error } = await supabase
        .from("budgets")
        .insert({
          ...budgetData,
          user_id: user.id,
          start_date: currentMonth,
        })
        .select("*, categories(*)")
        .single();

      if (error) throw error;

      setCategoryBudgets((prev) => [...prev, data]);
      return data;
    } catch (error) {
      console.error("Error adding category budget:", error.message);
      return null;
    }
  };

  const updateCategoryBudget = async (budgetId, updatedData) => {
    if (!user) return null;
    try {
      const { data, error } = await supabase
        .from("budgets")
        .update(updatedData)
        .eq("id", budgetId)
        .select("*, categories(*)")
        .single();

      if (error) throw error;

      setCategoryBudgets((prev) =>
        prev.map((b) => (b.id === budgetId ? data : b))
      );
      return data;
    } catch (error) {
      console.error("Error updating category budget:", error.message);
      return null;
    }
  };

  /**
   * Resets the current month's total budget and all category allocations.
   * @returns {Promise<boolean>} True if successful, false otherwise.
   *
   * NOTE: This function is deprecated and no longer used in the UI.
   * Use edit budget functionality instead.
   */
  /*
  const resetMonthlyBudget = async () => {
    if (!user) return false;
    try {
      const { error } = await supabase.rpc("reset_current_month_budget");
      if (error) throw error;

      // If successful, clear the local state to immediately update the UI
      setMonthlyBudget(null);
      setCategoryBudgets([]);
      return true;
    } catch (error) {
      console.error("Error resetting budget:", error.message);
      return false;
    }
  };
  */

  /**
   * Handle overspending by deducting from unallocated funds
   * @param {number} budgetId - The budget ID that was exceeded
   * @param {number} overageAmount - Amount exceeded
   * @returns {Promise<boolean>} Success status
   */
  const handleBudgetOverage = async (budgetId, overageAmount) => {
    if (!user || !monthlyBudget) return false;

    try {
      const currentUnallocated = unallocatedFunds;

      if (currentUnallocated >= overageAmount) {
        // Deduct from unallocated funds
        const newUnallocatedAmount = currentUnallocated - overageAmount;

        // Update monthly budget
        const { error: monthlyError } = await supabase
          .from("monthly_budgets")
          .update({ unallocated_funds: newUnallocatedAmount })
          .eq("id", monthlyBudget.id);

        if (monthlyError) throw monthlyError;

        // Record the overage
        const { error: overageError } = await supabase
          .from("budget_overages")
          .insert({
            user_id: user.id,
            budget_id: budgetId,
            month: currentMonth,
            overage_amount: overageAmount,
            from_unallocated_funds: overageAmount,
          });

        if (overageError) throw overageError;

        // Update local state
        setUnallocatedFunds(newUnallocatedAmount);
        return true;
      }

      return false; // Not enough unallocated funds
    } catch (error) {
      console.error("Error handling budget overage:", error.message);
      return false;
    }
  };

  /**
   * Calculate total spent amount for a specific category budget
   * @param {number} budgetId - The budget ID
   * @param {Array} transactions - Array of transactions
   * @param {string} targetMonth - Optional target month to calculate for (defaults to currentMonth)
   * @returns {number} Total spent amount
   */
  const calculateCategorySpent = (budgetId, transactions, targetMonth = null) => {
    const categoryBudget = categoryBudgets.find((b) => b.id === budgetId);
    if (!categoryBudget) return 0;

    const monthToCheck = targetMonth || currentMonth;

    return transactions
      .filter(
        (t) =>
          t.type === "expense" &&
          t.category_id === categoryBudget.category_id &&
          moment(t.transaction_date).format("YYYY-MM") ===
            moment(monthToCheck).format("YYYY-MM")
      )
      .reduce((sum, t) => sum + Number(t.amount), 0);
  };

  /**
   * Check for budget overages and automatically handle them
   * This now properly handles transactions with past dates within the current month
   * @param {Array} transactions - Array of transactions to check against
   */
  const checkAndHandleBudgetOverages = async (transactions) => {
    if (!categoryBudgets.length || !transactions.length) return;

    for (const budget of categoryBudgets) {
      const spent = calculateCategorySpent(budget.id, transactions);
      const budgetAmount = Number(budget.amount);

      if (spent > budgetAmount) {
        const overage = spent - budgetAmount;

        // Check if this overage hasn't been handled already
        const { data: existingOverage } = await supabase
          .from("budget_overages")
          .select("*")
          .eq("budget_id", budget.id)
          .eq("month", currentMonth)
          .single();

        if (!existingOverage) {
          await handleBudgetOverage(budget.id, overage);
        }
      }
    }
  };

  /**
   * Calculate current unallocated buffer (total budget - allocated categories - buffer used for overages)
   * @returns {number} Current unallocated amount
   */
  const getCurrentUnallocatedAmount = useCallback(() => {
    if (!monthlyBudget) return 0;

    const totalBudget = Number(monthlyBudget.total_amount);
    const totalAllocated = categoryBudgets.reduce(
      (sum, b) => sum + Number(b.amount),
      0
    );
    const totalOverageUsed = budgetOverages.reduce(
      (sum, o) => sum + Number(o.from_unallocated_funds),
      0
    );

    return totalBudget - totalAllocated - totalOverageUsed;
  }, [monthlyBudget, categoryBudgets, budgetOverages]);

  /**
   * Calculate total available for month-end transfer (includes unspent category amounts)
   * @param {Array} transactions - Current month transactions
   * @returns {object} Transfer calculation details
   */
  const calculateMonthEndTransferAmount = useCallback(
    (transactions = []) => {
      if (!monthlyBudget)
        return { totalAvailable: 0, baseUnallocated: 0, unspentAmount: 0 };

      const totalBudget = Number(monthlyBudget.total_amount);
      const totalAllocated = categoryBudgets.reduce(
        (sum, b) => sum + Number(b.amount),
        0
      );
      const totalOverageUsed = budgetOverages.reduce(
        (sum, o) => sum + Number(o.from_unallocated_funds),
        0
      );

      // Base unallocated amount
      const baseUnallocated = totalBudget - totalAllocated - totalOverageUsed;

      // Calculate unspent amounts in categories
      let totalUnspent = 0;
      categoryBudgets.forEach((budget) => {
        const categorySpent = transactions
          .filter(
            (t) => t.type === "expense" && t.category_id === budget.category_id
          )
          .reduce((sum, t) => sum + Number(t.amount), 0);

        const unspent = Math.max(0, Number(budget.amount) - categorySpent);
        totalUnspent += unspent;
      });

      return {
        totalAvailable: baseUnallocated + totalUnspent,
        baseUnallocated,
        unspentAmount: totalUnspent,
      };
    },
    [monthlyBudget, categoryBudgets, budgetOverages]
  );

  /**
   * Update unallocated funds amount
   * @param {number} newAmount - New unallocated funds amount
   */
  const updateUnallocatedFunds = async (newAmount) => {
    if (!user || !monthlyBudget) return false;

    try {
      const { error } = await supabase
        .from("monthly_budgets")
        .update({ unallocated_funds: newAmount })
        .eq("id", monthlyBudget.id);

      if (error) throw error;

      setUnallocatedFunds(newAmount);
      return true;
    } catch (error) {
      console.error("Error updating unallocated funds:", error.message);
      return false;
    }
  };

  /**
   * Validate if a transaction can be covered by available budget in pro mode
   * @param {number} categoryId - Category ID for the transaction
   * @param {number} amount - Transaction amount
   * @param {Array} transactions - Current transactions to calculate spent amounts (optional, will fetch if not provided)
   * @returns {object} Validation result with status and details
   */
  const validateTransactionBudget = useCallback(
    async (categoryId, amount, transactions = null) => {
      // If no monthly budget is set, allow the transaction (not in pro mode budgeting)
      if (!monthlyBudget || categoryBudgets.length === 0) {
        return {
          canProceed: true,
          message: "No budget constraints",
        };
      }

      // Find the category budget
      const categoryBudget = categoryBudgets.find(
        (b) => b.category_id === categoryId
      );

      // If no budget exists for this category, allow the transaction
      if (!categoryBudget) {
        return {
          canProceed: true,
          message: "No budget set for this category",
        };
      }

      // Fetch current transactions if not provided
      let currentTransactions = transactions;
      if (!currentTransactions) {
        const { data, error } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", user.id)
          .gte(
            "transaction_date",
            moment(currentMonth).startOf("month").toISOString()
          )
          .lt(
            "transaction_date",
            moment(currentMonth).add(1, "month").startOf("month").toISOString()
          );

        if (error) {
          console.error("Error fetching transactions for validation:", error);
          return {
            canProceed: true,
            message: "Could not validate budget",
          };
        }
        currentTransactions = data || [];
      }

      // Calculate current spending for this category in current month
      const currentSpent = currentTransactions
        .filter(
          (t) =>
            t.type === "expense" &&
            t.category_id === categoryId &&
            moment(t.transaction_date).format("YYYY-MM") ===
              moment(currentMonth).format("YYYY-MM")
        )
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const budgetLimit = Number(categoryBudget.amount);
      const remainingCategoryBudget = Math.max(0, budgetLimit - currentSpent);
      const currentUnallocated = getCurrentUnallocatedAmount();

      // Check if transaction amount can be covered
      if (amount <= remainingCategoryBudget) {
        return {
          canProceed: true,
          message: "Within category budget",
        };
      }

      // Check if overage can be covered by unallocated funds
      const overageAmount = amount - remainingCategoryBudget;

      if (overageAmount <= currentUnallocated) {
        return {
          canProceed: true,
          message: `Will use ₹${overageAmount.toFixed(
            2
          )} from unallocated funds`,
        };
      }

      // Transaction cannot be covered
      const shortage = overageAmount - currentUnallocated;
      return {
        canProceed: false,
        message: `Insufficient budget. You need ₹${shortage.toFixed(
          2
        )} more. Category has ₹${remainingCategoryBudget.toFixed(
          2
        )} remaining, and unallocated buffer has ₹${currentUnallocated.toFixed(
          2
        )}.`,
        details: {
          remainingCategoryBudget: remainingCategoryBudget.toFixed(2),
          availableUnallocated: currentUnallocated.toFixed(2),
          shortageAmount: shortage.toFixed(2),
          totalRequired: amount.toFixed(2),
        },
      };
    },
    [
      monthlyBudget,
      categoryBudgets,
      currentMonth,
      getCurrentUnallocatedAmount,
      user,
    ]
  );

  return {
    monthlyBudget,
    categoryBudgets,
    unallocatedFunds,
    budgetOverages,
    loading,
    setMonthlyBudgetAmount,
    addCategoryBudget,
    updateCategoryBudget,
    handleBudgetOverage,
    calculateCategorySpent,
    checkAndHandleBudgetOverages,
    updateUnallocatedFunds,
    getCurrentUnallocatedAmount,
    calculateMonthEndTransferAmount,
    validateTransactionBudget,
    refresh: fetchBudgets,
  };
};
