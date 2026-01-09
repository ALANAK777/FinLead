import { useState, useEffect, useCallback } from "react";
import { supabase } from "../config/supabase";
import { useAuth } from "../contexts/AuthContext";
import moment from "moment";

/**
 * Hook for managing savings plans and their allocations
 */
export const useSavingsPlans = () => {
  const { user } = useAuth();
  const [savingsPlans, setSavingsPlans] = useState([]);
  const [planAllocations, setPlanAllocations] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSavingsPlans = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    try {
      // Fetch financial goals (savings plans)
      const { data: goalsData, error: goalsError } = await supabase
        .from("financial_goals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (goalsError) throw goalsError;

      // Fetch allocation percentages for each goal
      const { data: allocationsData, error: allocationsError } = await supabase
        .from("savings_plan_allocations")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_active", true);

      if (allocationsError) throw allocationsError;

      setSavingsPlans(goalsData || []);
      setPlanAllocations(allocationsData || []);
    } catch (error) {
      console.error("Error fetching savings plans:", error.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSavingsPlans();
  }, [fetchSavingsPlans]);

  /**
   * Create a new savings plan
   * @param {Object} planData - The savings plan data
   * @param {number} allocationPercentage - Percentage of unallocated funds to allocate
   * @returns {Promise<Object|null>} The created plan or null on error
   */
  const createSavingsPlan = async (planData, allocationPercentage = 50) => {
    if (!user) return null;

    try {
      // Create the financial goal
      const { data: goalData, error: goalError } = await supabase
        .from("financial_goals")
        .insert({
          ...planData,
          user_id: user.id,
        })
        .select()
        .single();

      if (goalError) throw goalError;

      // Create the allocation record
      const { data: allocationData, error: allocationError } = await supabase
        .from("savings_plan_allocations")
        .insert({
          user_id: user.id,
          goal_id: goalData.id,
          allocation_percentage: allocationPercentage,
          is_active: true,
        })
        .select()
        .single();

      if (allocationError) throw allocationError;

      // Update local state
      setSavingsPlans(prev => [goalData, ...prev]);
      setPlanAllocations(prev => [...prev, allocationData]);

      return { goal: goalData, allocation: allocationData };
    } catch (error) {
      console.error("Error creating savings plan:", error.message);
      return null;
    }
  };

  /**
   * Update allocation percentage for a savings plan
   * @param {number} goalId - The goal ID
   * @param {number} newPercentage - New allocation percentage
   * @returns {Promise<boolean>} Success status
   */
  const updatePlanAllocation = async (goalId, newPercentage) => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from("savings_plan_allocations")
        .update({ 
          allocation_percentage: newPercentage,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id)
        .eq("goal_id", goalId);

      if (error) throw error;

      // Update local state
      setPlanAllocations(prev =>
        prev.map(allocation =>
          allocation.goal_id === goalId
            ? { ...allocation, allocation_percentage: newPercentage }
            : allocation
        )
      );

      return true;
    } catch (error) {
      console.error("Error updating plan allocation:", error.message);
      return false;
    }
  };

  /**
   * Deactivate a savings plan (stop allocating funds to it)
   * @param {number} goalId - The goal ID
   * @returns {Promise<boolean>} Success status
   */
  const deactivateSavingsPlan = async (goalId) => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from("savings_plan_allocations")
        .update({ 
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id)
        .eq("goal_id", goalId);

      if (error) throw error;

      // Update local state
      setPlanAllocations(prev =>
        prev.map(allocation =>
          allocation.goal_id === goalId
            ? { ...allocation, is_active: false }
            : allocation
        )
      );

      return true;
    } catch (error) {
      console.error("Error deactivating savings plan:", error.message);
      return false;
    }
  };

  /**
   * Reactivate a savings plan
   * @param {number} goalId - The goal ID
   * @param {number} allocationPercentage - Allocation percentage
   * @returns {Promise<boolean>} Success status
   */
  const reactivateSavingsPlan = async (goalId, allocationPercentage = 50) => {
    if (!user) return false;

    try {
      // Check if allocation record exists
      const existingAllocation = planAllocations.find(a => a.goal_id === goalId);

      if (existingAllocation) {
        // Update existing record
        const { error } = await supabase
          .from("savings_plan_allocations")
          .update({ 
            is_active: true,
            allocation_percentage: allocationPercentage,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", user.id)
          .eq("goal_id", goalId);

        if (error) throw error;

        // Update local state
        setPlanAllocations(prev =>
          prev.map(allocation =>
            allocation.goal_id === goalId
              ? { ...allocation, is_active: true, allocation_percentage: allocationPercentage }
              : allocation
          )
        );
      } else {
        // Create new allocation record
        const { data, error } = await supabase
          .from("savings_plan_allocations")
          .insert({
            user_id: user.id,
            goal_id: goalId,
            allocation_percentage: allocationPercentage,
            is_active: true,
          })
          .select()
          .single();

        if (error) throw error;

        setPlanAllocations(prev => [...prev, data]);
      }

      return true;
    } catch (error) {
      console.error("Error reactivating savings plan:", error.message);
      return false;
    }
  };

  /**
   * Get allocation percentage for a specific goal
   * @param {number} goalId - The goal ID
   * @returns {number} Allocation percentage (0 if not found or inactive)
   */
  const getPlanAllocation = (goalId) => {
    const allocation = planAllocations.find(a => a.goal_id === goalId && a.is_active);
    return allocation?.allocation_percentage || 0;
  };

  /**
   * Get all active savings plans with their allocations
   * @returns {Array} Array of plans with allocation data
   */
  const getActivePlansWithAllocations = () => {
    return savingsPlans
      .map(plan => ({
        ...plan,
        allocation: getPlanAllocation(plan.id),
        isActive: getPlanAllocation(plan.id) > 0,
      }))
      .filter(plan => plan.isActive);
  };

  /**
   * Calculate total allocation percentage
   * @returns {number} Total percentage allocated
   */
  const getTotalAllocationPercentage = () => {
    return planAllocations
      .filter(a => a.is_active)
      .reduce((sum, a) => sum + Number(a.allocation_percentage), 0);
  };

  /**
   * Transfer unallocated funds to active savings plans
   * @param {number} unallocatedAmount - Amount to transfer
   * @returns {Promise<boolean>} Success status
   */
  const transferUnallocatedFunds = async (unallocatedAmount) => {
    if (!user || unallocatedAmount <= 0) return false;

    try {
      const activePlans = getActivePlansWithAllocations();
      
      if (activePlans.length === 0) return false;

      // Transfer funds to each active plan based on allocation percentage
      for (const plan of activePlans) {
        const transferAmount = unallocatedAmount * (plan.allocation / 100);
        
        if (transferAmount > 0) {
          // Update the goal's current amount
          const { error: goalError } = await supabase
            .from("financial_goals")
            .update({
              current_amount: plan.current_amount + transferAmount,
            })
            .eq("id", plan.id);

          if (goalError) throw goalError;

          // Record the contribution
          const { error: trackingError } = await supabase
            .from("goal_tracking")
            .insert({
              user_id: user.id,
              goal_id: plan.id,
              contribution_amount: transferAmount,
              note: `Automatic transfer from unallocated funds for ${moment().format('MMMM YYYY')}`,
              contributed_at: new Date().toISOString(),
            });

          if (trackingError) throw trackingError;
        }
      }

      // Refresh data
      await fetchSavingsPlans();
      return true;
    } catch (error) {
      console.error("Error transferring unallocated funds:", error.message);
      return false;
    }
  };

  /**
   * Auto-balance allocations to ensure they total 100%
   * @returns {Promise<boolean>} Success status
   */
  const autoBalanceAllocations = async () => {
    if (!user) return false;

    try {
      const activePlans = getActivePlansWithAllocations();
      
      if (activePlans.length === 0) return true;

      // Distribute equally among active plans
      const equalPercentage = 100 / activePlans.length;

      for (const plan of activePlans) {
        await updatePlanAllocation(plan.id, equalPercentage);
      }

      return true;
    } catch (error) {
      console.error("Error auto-balancing allocations:", error.message);
      return false;
    }
  };

  return {
    savingsPlans,
    planAllocations,
    loading,
    createSavingsPlan,
    updatePlanAllocation,
    deactivateSavingsPlan,
    reactivateSavingsPlan,
    getPlanAllocation,
    getActivePlansWithAllocations,
    getTotalAllocationPercentage,
    transferUnallocatedFunds,
    autoBalanceAllocations,
    refresh: fetchSavingsPlans,
  };
};