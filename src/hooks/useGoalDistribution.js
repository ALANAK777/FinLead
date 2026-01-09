import { useState, useEffect, useCallback } from "react";
import { supabase } from "../config/supabase";
import { useAuth } from "../contexts/AuthContext";

/**
 * Hook for managing goal distribution percentages.
 */
export const useGoalDistribution = () => {
  const { user } = useAuth();
  const [goalDistributions, setGoalDistributions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch goal distributions
  const fetchGoalDistributions = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data, error } = await supabase.rpc(
        "get_active_goals_with_distribution",
        {
          p_user_id: user.id,
        }
      );

      if (error) throw error;
      setGoalDistributions(data || []);
    } catch (error) {
      console.error("Error fetching goal distributions:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchGoalDistributions();
  }, [fetchGoalDistributions]);

  // Update distribution percentage for a specific goal
  const updateGoalDistribution = async (goalId, percentage) => {
    if (!user) return false;

    try {
      const { error } = await supabase.from("goal_distributions").upsert(
        {
          user_id: user.id,
          goal_id: goalId,
          distribution_percentage: percentage,
          is_active: true,
        },
        {
          onConflict: "user_id,goal_id",
          ignoreDuplicates: false,
        }
      );

      if (error) throw error;

      // Update local state
      setGoalDistributions((prev) =>
        prev.map((goal) =>
          goal.goal_id === goalId
            ? { ...goal, distribution_percentage: percentage }
            : goal
        )
      );

      return true;
    } catch (error) {
      console.error("Error updating goal distribution:", error);
      return false;
    }
  };

  // Set distributions for multiple goals at once
  const setMultipleDistributions = async (distributions) => {
    if (!user) return false;

    try {
      // Validate that percentages add up to 100
      const totalPercentage = distributions.reduce(
        (sum, dist) => sum + dist.percentage,
        0
      );
      if (Math.abs(totalPercentage - 100) > 0.01) {
        throw new Error("Percentages must add up to 100%");
      }

      // Update all distributions
      const updates = distributions.map((dist) => ({
        user_id: user.id,
        goal_id: dist.goalId,
        distribution_percentage: dist.percentage,
        is_active: true,
      }));

      const { error } = await supabase
        .from("goal_distributions")
        .upsert(updates, {
          onConflict: "user_id,goal_id",
          ignoreDuplicates: false,
        });

      if (error) throw error;

      // Refresh data
      await fetchGoalDistributions();
      return true;
    } catch (error) {
      console.error("Error setting multiple distributions:", error);
      return false;
    }
  };

  // Reset distributions (equal distribution)
  const resetToEqualDistribution = async () => {
    if (!user || goalDistributions.length === 0) return false;

    const equalPercentage = 100 / goalDistributions.length;
    const distributions = goalDistributions.map((goal) => ({
      goalId: goal.goal_id,
      percentage: equalPercentage,
    }));

    return await setMultipleDistributions(distributions);
  };

  // Clear all distributions (will use equal distribution in transfers)
  const clearDistributions = async () => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from("goal_distributions")
        .update({ is_active: false })
        .eq("user_id", user.id);

      if (error) throw error;

      // Refresh data
      await fetchGoalDistributions();
      return true;
    } catch (error) {
      console.error("Error clearing distributions:", error);
      return false;
    }
  };

  // Check if distributions are set up
  const hasDistributionsSet = goalDistributions.some(
    (goal) => goal.distribution_percentage > 0
  );

  // Check if distributions are valid (add up to 100%)
  const totalPercentage = goalDistributions.reduce(
    (sum, goal) => sum + Number(goal.distribution_percentage || 0),
    0
  );
  const isValidDistribution = Math.abs(totalPercentage - 100) < 0.01;

  return {
    goalDistributions,
    loading,
    hasDistributionsSet,
    isValidDistribution,
    totalPercentage,
    updateGoalDistribution,
    setMultipleDistributions,
    resetToEqualDistribution,
    clearDistributions,
    refresh: fetchGoalDistributions,
  };
};
