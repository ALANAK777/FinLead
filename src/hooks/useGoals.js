import { useState, useEffect, useCallback } from "react";
import { supabase } from "../config/supabase";
import { useAuth } from "../contexts/AuthContext";

// Utility function to sort goals: uncompleted first, then by creation date
const sortGoals = (goals) => {
  return goals.sort((a, b) => {
    // First sort by completion status (uncompleted first)
    if (a.is_achieved !== b.is_achieved) {
      return a.is_achieved - b.is_achieved; // false (0) comes before true (1)
    }
    // Then sort by creation date (newest first within each group)
    return new Date(b.created_at) - new Date(a.created_at);
  });
};

export const useGoals = () => {
  const { user } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchGoals = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const { data, error } = await supabase
      .from("financial_goals")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching goals:", error.message);
    } else {
      // Sort goals to show uncompleted goals first, then completed goals
      setGoals(sortGoals(data));
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const addGoal = async (goalData) => {
    if (!user) return null;
    try {
      const { data, error } = await supabase
        .from("financial_goals")
        .insert({ ...goalData, user_id: user.id })
        .select()
        .single();

      if (error) throw error;

      // Insert the new goal and maintain sorting (uncompleted first, then by creation date)
      setGoals((prev) => sortGoals([data, ...prev]));
      return data;
    } catch (error) {
      console.error("Error adding goal:", error.message);
      return null;
    }
  };

  /**
   * Adds a contribution to a specific financial goal using the RPC function.
   * @param {number} goalId - The ID of the goal to update.
   * @param {number} amount - The amount to contribute.
   * @returns {Promise<boolean>} True if successful, false otherwise.
   */
  const addContribution = async (goalId, amount) => {
    if (!user) return false;
    try {
      // Try using RPC function first
      const { error: rpcError } = await supabase.rpc("add_goal_contribution", {
        goal_id_to_update: goalId,
        contribution_amount: amount,
      });

      if (rpcError) {
        console.warn(
          "RPC function failed, using direct updates:",
          rpcError.message
        );

        // Fallback to direct updates
        const { data: currentGoal, error: fetchError } = await supabase
          .from("financial_goals")
          .select("current_amount")
          .eq("id", goalId)
          .single();

        if (fetchError) throw fetchError;

        const newAmount = Number(currentGoal.current_amount) + Number(amount);
        const { error: updateError } = await supabase
          .from("financial_goals")
          .update({ current_amount: newAmount })
          .eq("id", goalId);

        if (updateError) throw updateError;

        // Record the contribution
        const { error: trackingError } = await supabase
          .from("goal_tracking")
          .insert({
            user_id: user.id,
            goal_id: goalId,
            contribution_amount: amount,
            note: "Manual contribution",
            contributed_at: new Date().toISOString(),
            contribution_source: "manual",
          });

        if (trackingError) {
          console.warn("Failed to record contribution:", trackingError.message);
        }
      }

      // If successful, update the local state for immediate UI feedback
      setGoals((prevGoals) => {
        const updatedGoals = prevGoals.map((goal) =>
          goal.id === goalId
            ? {
                ...goal,
                current_amount: Number(goal.current_amount) + Number(amount),
              }
            : goal
        );

        // Maintain sorting after updating contribution
        return sortGoals(updatedGoals);
      });
      return true;
    } catch (error) {
      console.error("Error adding contribution:", error.message);
      return false;
    }
  };

  /**
   * Transfers funds from one goal to another goal
   * @param {number} fromGoalId - The ID of the source goal
   * @param {number} toGoalId - The ID of the destination goal
   * @param {number} amount - The amount to transfer
   * @returns {Promise<boolean>} True if successful, false otherwise
   */
  const transferFunds = async (fromGoalId, toGoalId, amount) => {
    if (!user) return false;

    try {
      // First, check if source goal has sufficient funds
      const { data: sourceGoal, error: sourceError } = await supabase
        .from("financial_goals")
        .select("current_amount, title")
        .eq("id", fromGoalId)
        .single();

      if (sourceError) throw sourceError;

      if (sourceGoal.current_amount < amount) {
        throw new Error("Insufficient funds in source goal");
      }

      // Get destination goal info and check if transfer would exceed target
      const { data: destGoal, error: destError } = await supabase
        .from("financial_goals")
        .select("title, current_amount, target_amount")
        .eq("id", toGoalId)
        .single();

      if (destError) throw destError;

      // Check if transfer would exceed the destination goal's target amount
      const newDestAmount = Number(destGoal.current_amount) + Number(amount);
      if (newDestAmount > destGoal.target_amount) {
        const maxTransferAmount =
          destGoal.target_amount - destGoal.current_amount;
        throw new Error(
          `Transfer would exceed goal target. Maximum transferable amount to "${
            destGoal.title
          }" is ${maxTransferAmount.toFixed(2)}`
        );
      }

      // Perform the transfer using atomic operations
      const { error: transferError } = await supabase.rpc(
        "transfer_goal_funds",
        {
          from_goal_id: fromGoalId,
          to_goal_id: toGoalId,
          transfer_amount: amount,
          transfer_user_id: user.id,
        }
      );

      if (transferError) {
        console.warn(
          "RPC transfer failed, using manual transaction:",
          transferError.message
        );

        // Fallback to manual transaction
        // Get current amounts first
        const { data: currentSourceGoal, error: fetchSourceError } =
          await supabase
            .from("financial_goals")
            .select("current_amount")
            .eq("id", fromGoalId)
            .single();

        if (fetchSourceError) throw fetchSourceError;

        const { data: currentDestGoal, error: fetchDestError } = await supabase
          .from("financial_goals")
          .select("current_amount")
          .eq("id", toGoalId)
          .single();

        if (fetchDestError) throw fetchDestError;

        // Subtract from source goal
        const newSourceAmount =
          Number(currentSourceGoal.current_amount) - Number(amount);
        const { error: subtractError } = await supabase
          .from("financial_goals")
          .update({ current_amount: newSourceAmount })
          .eq("id", fromGoalId);

        if (subtractError) throw subtractError;

        // Add to destination goal
        const newDestAmount =
          Number(currentDestGoal.current_amount) + Number(amount);
        const { error: addError } = await supabase
          .from("financial_goals")
          .update({ current_amount: newDestAmount })
          .eq("id", toGoalId);

        if (addError) {
          // Rollback the subtraction
          await supabase
            .from("financial_goals")
            .update({ current_amount: currentSourceGoal.current_amount })
            .eq("id", fromGoalId);
          throw addError;
        }

        // Log the transfer in goal tracking
        const transferTime = new Date().toISOString();

        // Log withdrawal from source
        await supabase.from("goal_tracking").insert({
          user_id: user.id,
          goal_id: fromGoalId,
          contribution_amount: -amount,
          note: `Transfer to ${destGoal.title}`,
          contributed_at: transferTime,
          contribution_source: "transfer_out",
        });

        // Log addition to destination
        await supabase.from("goal_tracking").insert({
          user_id: user.id,
          goal_id: toGoalId,
          contribution_amount: amount,
          note: `Transfer from ${sourceGoal.title}`,
          contributed_at: transferTime,
          contribution_source: "transfer_in",
        });
      }

      // Update local state for immediate UI feedback
      setGoals((prevGoals) => {
        const updatedGoals = prevGoals.map((goal) => {
          if (goal.id === fromGoalId) {
            return {
              ...goal,
              current_amount: Number(goal.current_amount) - Number(amount),
            };
          } else if (goal.id === toGoalId) {
            return {
              ...goal,
              current_amount: Number(goal.current_amount) + Number(amount),
            };
          }
          return goal;
        });

        // Maintain sorting after transferring funds
        return sortGoals(updatedGoals);
      });

      return true;
    } catch (error) {
      console.error("Error transferring funds:", error.message);
      return false;
    }
  };

  return {
    goals,
    loading,
    addGoal,
    addContribution,
    transferFunds,
    refresh: fetchGoals,
  };
};
