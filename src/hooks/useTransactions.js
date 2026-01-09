import { useState, useEffect, useCallback } from "react";
import { supabase } from "../config/supabase";
import { useAuth } from "../contexts/AuthContext";
import moment from "moment"; // Import moment for date calculations

/**
 * A custom hook to manage all transaction-related data and logic.
 * @returns {object} An object containing transactions, summary data, loading state, and functions.
 */
export const useTransactions = (budgetHook = null) => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false); // For pull-to-refresh only
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });

  // --- FIX: Updated calculateSummary function ---
  // This function now calculates the summary for the CURRENT MONTH ONLY.
  const calculateSummary = useCallback((data) => {
    const startOfMonth = moment().startOf("month");
    const endOfMonth = moment().endOf("month");

    // Filter transactions to include only those within the current month
    const monthlyTransactions = data.filter((t) =>
      moment(t.transaction_date).isBetween(startOfMonth, endOfMonth, null, "[]")
    );

    const income = monthlyTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const expense = monthlyTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    setSummary({ income, expense, balance: income - expense });
  }, []);

  const fetchTransactions = useCallback(async (showRefreshIndicator = false) => {
    if (!user) return;
    
    // Only show loading indicator on initial load
    if (transactions.length === 0) {
      setLoading(true);
    }
    
    // Show refresh indicator only when explicitly requested (pull-to-refresh)
    if (showRefreshIndicator) {
      setIsRefreshing(true);
    }

    // We still fetch all transactions, but the summary calculation will filter them.
    const { data, error } = await supabase
      .from("transactions")
      .select("*, categories(*)")
      .eq("user_id", user.id)
      .order("transaction_date", { ascending: false });

    if (error) {
      console.error("Error fetching transactions:", error.message);
    } else {
      setTransactions(data || []);
      calculateSummary(data || []); // Calculate summary based on all fetched data
    }
    setLoading(false);
    setIsRefreshing(false);
  }, [user, calculateSummary, transactions.length]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const addTransaction = async (transactionData) => {
    if (!user) return null;
    try {
      const { data, error } = await supabase
        .from("transactions")
        .insert({ ...transactionData, user_id: user.id })
        .select("*, categories(*)")
        .single();

      if (error) throw error;

      const newTransactions = [data, ...transactions];
      setTransactions(newTransactions);
      calculateSummary(newTransactions); // Recalculate summary with the new transaction

      // Check for budget overages if this is an expense transaction and budgetHook is available
      if (data.type === 'expense' && budgetHook && budgetHook.checkAndHandleBudgetOverages) {
        try {
          await budgetHook.checkAndHandleBudgetOverages(newTransactions);
          // Refresh budget data to update unallocated funds
          if (budgetHook.refresh) {
            await budgetHook.refresh();
          }
        } catch (budgetError) {
          console.error("Error checking budget overages:", budgetError);
          // Don't fail the transaction if budget checking fails
        }
      }

      return data;
    } catch (error) {
      console.error("Error adding transaction:", error.message);
      return null;
    }
  };

  return {
    transactions,
    summary,
    loading,
    isRefreshing,
    addTransaction,
    refresh: fetchTransactions,
  };
};
