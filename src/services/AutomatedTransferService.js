import { supabase } from "../config/supabase";
import moment from "moment";

/**
 * Service for handling automated monthly transfers and scheduling.
 */
export const AutomatedTransferService = {
  /**
   * Checks if automated transfer should be executed for the user.
   * @param {string} userId - The user's ID
   * @returns {Promise<boolean>} Whether transfer should be executed
   */
  shouldExecuteAutomatedTransfer: async (userId) => {
    try {
      const today = moment();
      const isFirstOfMonth = today.date() === 1;
      
      if (!isFirstOfMonth) return false;
      
      // Check if user has automated transfers enabled
      const { data: automatedSettings } = await supabase
        .from("automated_transfers")
        .select("*")
        .eq("user_id", userId)
        .eq("is_enabled", true)
        .single();
      
      if (!automatedSettings) return false;
      
      // Check if transfer already executed this month
      const currentMonth = today.startOf("month").format("YYYY-MM-DD");
      const { data: existingTransfer } = await supabase
        .from("buffer_transfers")
        .select("*")
        .eq("user_id", userId)
        .eq("month", currentMonth)
        .eq("is_automated", true)
        .single();
      
      return !existingTransfer;
    } catch (error) {
      console.error("Error checking automated transfer status:", error);
      return false;
    }
  },

  /**
   * Executes automated transfer using database function.
   * @param {string} userId - The user's ID
   * @returns {Promise<object>} Transfer result
   */
  executeAutomatedTransfer: async (userId) => {
    try {
      const { data, error } = await supabase
        .rpc("execute_automated_buffer_transfer", {
          p_user_id: userId
        });

      if (error) throw error;

      // Update last executed month
      const currentMonth = moment().startOf("month").format("YYYY-MM-DD");
      const nextMonth = moment().add(1, "month").startOf("month").format("YYYY-MM-DD");
      
      await supabase
        .from("automated_transfers")
        .update({
          last_executed_month: currentMonth,
          next_execution_date: nextMonth
        })
        .eq("user_id", userId);

      return data[0] || { success: false, message: "No data returned" };
    } catch (error) {
      console.error("Error executing automated transfer:", error);
      return {
        success: false,
        message: error.message || "Failed to execute automated transfer",
        transferred_amount: 0,
        goals_updated: 0
      };
    }
  },

  /**
   * Enables or disables automated transfers for a user.
   * @param {string} userId - The user's ID
   * @param {boolean} enabled - Whether to enable automated transfers
   * @returns {Promise<boolean>} Success status
   */
  setAutomatedTransferEnabled: async (userId, enabled) => {
    try {
      const nextExecution = enabled 
        ? moment().add(1, "month").startOf("month").format("YYYY-MM-DD")
        : null;

      const { error } = await supabase
        .from("automated_transfers")
        .upsert({
          user_id: userId,
          is_enabled: enabled,
          next_execution_date: nextExecution
        }, { onConflict: "user_id" });

      if (error) throw error;
      return true;
    } catch (error) {
      console.error("Error setting automated transfer:", error);
      return false;
    }
  },

  /**
   * Gets automated transfer settings for a user.
   * @param {string} userId - The user's ID
   * @returns {Promise<object|null>} Automated transfer settings
   */
  getAutomatedTransferSettings: async (userId) => {
    try {
      const { data, error } = await supabase
        .from("automated_transfers")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      return data;
    } catch (error) {
      console.error("Error fetching automated transfer settings:", error);
      return null;
    }
  },

  /**
   * Checks and executes pending automated transfers for all users.
   * This would typically be called by a scheduled job.
   * @returns {Promise<Array>} Array of execution results
   */
  processPendingAutomatedTransfers: async () => {
    try {
      const today = moment().format("YYYY-MM-DD");
      
      // Get all users with pending automated transfers
      const { data: pendingTransfers, error } = await supabase
        .from("automated_transfers")
        .select("user_id")
        .eq("is_enabled", true)
        .eq("next_execution_date", today);

      if (error) throw error;

      const results = [];
      for (const transfer of pendingTransfers || []) {
        const result = await this.executeAutomatedTransfer(transfer.user_id);
        results.push({
          userId: transfer.user_id,
          ...result
        });
      }

      return results;
    } catch (error) {
      console.error("Error processing pending automated transfers:", error);
      return [];
    }
  }
};