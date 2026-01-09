import { supabase } from "../config/supabase";
import moment from "moment";

/**
 * Service for handling month-end financial operations.
 * Note: Manual transfers have been removed. Only automatic transfers on 1st of month are supported via AutomatedTransferService.
 */
export const MonthEndService = {
  /**
   * Checks if month-end processing should be triggered.
   * This is a utility function for informational purposes only.
   * @param {string} userId - The user's ID
   * @returns {Promise<boolean>} Whether month-end processing is needed
   */
  shouldTriggerMonthEndProcessing: async (userId) => {
    try {
      const currentMonth = moment().startOf("month").format("YYYY-MM-DD");
      const lastDayOfMonth = moment().endOf("month");
      const today = moment();

      // Only trigger on the last 3 days of the month
      if (today.diff(lastDayOfMonth, "days") > -3) {
        return false;
      }

      // Check if processing has already been done for this month
      const { data: existingTransfer } = await supabase
        .from("buffer_transfers")
        .select("*")
        .eq("user_id", userId)
        .eq("month", currentMonth)
        .single();

      return !existingTransfer; // Return true if no transfer has been done yet
    } catch (error) {
      console.error("Error checking month-end processing:", error);
      return false;
    }
  },

  /**
   * Gets the history of buffer transfers.
   * @param {string} userId - The user's ID
   * @param {number} limit - Number of records to fetch
   * @returns {Promise<Array>} Array of transfer records
   */
  getTransferHistory: async (userId, limit = 6) => {
    try {
      const { data, error } = await supabase
        .from("buffer_transfers")
        .select("*")
        .eq("user_id", userId)
        .order("transfer_date", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Error fetching transfer history:", error);
      return [];
    }
  }
};