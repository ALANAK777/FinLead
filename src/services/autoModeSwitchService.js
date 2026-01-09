import { supabase } from "../config/supabase";
import moment from "moment";

/**
 * Service to handle automatic mode switching when scheduled dates arrive
 *
 * TESTING MODE: Set to true to use 1-minute intervals instead of month-based switching
 */
const TESTING_MODE = false;

/**
 * Service to handle automatic mode switching when scheduled dates arrive
 */
export const autoModeSwitchService = {
  /**
   * Check and process all pending mode switches for today's date (or current time in testing mode)
   * @returns {Promise<number>} Number of switches processed
   */
  async processScheduledSwitches() {
    try {
      let comparisonValue, comparisonFormat;

      if (TESTING_MODE) {
        // In testing mode, compare with current timestamp
        comparisonValue = moment().format("YYYY-MM-DD HH:mm:ss");
        comparisonFormat = "timestamp";
        console.log(
          "🧪 TESTING MODE: Checking for scheduled mode switches before time:",
          comparisonValue
        );
      } else {
        // Normal mode: compare with today's date
        comparisonValue = moment().format("YYYY-MM-DD");
        comparisonFormat = "date";
        console.log(
          "🔄 Checking for scheduled mode switches for date:",
          comparisonValue
        );
      }

      // Find all users with pending mode switches for today/now or earlier
      const { data: pendingSwitches, error: fetchError } = await supabase
        .from("profiles")
        .select("id, app_mode, pending_mode, mode_switch_date, full_name")
        .not("pending_mode", "is", null)
        .not("mode_switch_date", "is", null)
        .lte("mode_switch_date", comparisonValue);

      if (fetchError) {
        console.error("❌ Error fetching pending switches:", fetchError);
        throw fetchError;
      }

      if (!pendingSwitches || pendingSwitches.length === 0) {
        console.log("✅ No scheduled mode switches found for today");
        return 0;
      }

      console.log(
        `🔄 Processing ${pendingSwitches.length} scheduled mode switches`
      );
      let processedCount = 0;

      // Process each pending switch
      for (const userProfile of pendingSwitches) {
        const success = await this.executeModeSwitch(userProfile);
        if (success) {
          processedCount++;
        }
      }

      console.log(`✅ Successfully processed ${processedCount} mode switches`);
      return processedCount;
    } catch (error) {
      console.error("💥 Error in processScheduledSwitches:", error);
      return 0;
    }
  },

  /**
   * Execute a mode switch for a specific user
   * @param {Object} userProfile - User profile with pending switch data
   * @returns {Promise<boolean>} Success status
   */
  async executeModeSwitch(userProfile) {
    const {
      id: userId,
      app_mode: currentMode,
      pending_mode: targetMode,
      full_name,
    } = userProfile;

    try {
      console.log(
        `🔄 Switching user ${full_name} from ${currentMode} to ${targetMode}`
      );

      // Update the user's profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          app_mode: targetMode,
          pending_mode: null,
          mode_switch_date: null,
        })
        .eq("id", userId);

      if (profileError) {
        console.error(
          `❌ Error updating profile for user ${userId}:`,
          profileError
        );
        throw profileError;
      }

      // Remove the scheduled switch record
      const { error: scheduleError } = await supabase
        .from("mode_switch_scheduled")
        .delete()
        .eq("user_id", userId);

      if (scheduleError) {
        console.error(
          `❌ Error removing scheduled switch for user ${userId}:`,
          scheduleError
        );
        // Don't throw here as the main switch was successful
      }

      // Create a notification or log entry for the user
      await this.createModeSwitchNotification(userId, currentMode, targetMode);

      console.log(
        `✅ Successfully switched user ${full_name} to ${targetMode} mode`
      );
      return true;
    } catch (error) {
      console.error(
        `💥 Error executing mode switch for user ${userId}:`,
        error
      );
      return false;
    }
  },

  /**
   * Create a notification for completed mode switch
   * @param {string} userId - User ID
   * @param {string} fromMode - Previous mode
   * @param {string} toMode - New mode
   * @returns {Promise<void>}
   */
  async createModeSwitchNotification(userId, fromMode, toMode) {
    try {
      const modeNames = {
        normal: "Normal Mode",
        pro: "Pro Mode",
      };

      const { error } = await supabase.from("ai_insights").insert({
        user_id: userId,
        insight_type: "mode_switch",
        title: "App Mode Changed",
        content: `Your app has automatically switched from ${modeNames[fromMode]} to ${modeNames[toMode]} as scheduled. Your new features are now available!`,
        is_read: false,
      });

      if (error) {
        console.error("❌ Error creating mode switch notification:", error);
      }
    } catch (error) {
      console.error("💥 Error in createModeSwitchNotification:", error);
    }
  },

  /**
   * Check if user needs to set up Pro Mode after automatic switch
   * @param {string} userId - User ID
   * @param {string} targetMode - The mode they switched to
   * @returns {Promise<void>}
   */
  async handlePostSwitchSetup(userId, targetMode) {
    if (targetMode === "pro") {
      // Check if user has monthly budget set up
      const currentMonth = moment().format("YYYY-MM-01");

      const { data: monthlyBudget } = await supabase
        .from("monthly_budgets")
        .select("id")
        .eq("user_id", userId)
        .eq("month", currentMonth)
        .single();

      if (!monthlyBudget) {
        // Create a notification to set up budget
        await supabase.from("ai_insights").insert({
          user_id: userId,
          insight_type: "setup_required",
          title: "Set Up Your Pro Mode Budget",
          content:
            "Welcome to Pro Mode! Complete your monthly budget setup to start tracking your spending goals and manage your finances effectively.",
          is_read: false,
        });
      }
    }
  },

  /**
   * Get users who need to switch modes today (or now in testing mode)
   * @returns {Promise<Array>} Array of users with pending switches
   */
  async getPendingSwitchesForToday() {
    const comparisonValue = TESTING_MODE
      ? moment().format("YYYY-MM-DD HH:mm:ss")
      : moment().format("YYYY-MM-DD");

    if (TESTING_MODE) {
      console.log(
        "🧪 TESTING MODE: Checking for switches before time:",
        comparisonValue
      );
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, app_mode, pending_mode, mode_switch_date")
      .not("pending_mode", "is", null)
      .lte("mode_switch_date", comparisonValue);

    if (error) {
      console.error("Error fetching pending switches:", error);
      return [];
    }

    return data || [];
  },

  /**
   * Initialize automatic mode switch checking for the current user
   * This should be called when the app starts
   * @param {string} userId - Current user ID
   * @returns {Promise<boolean>} Whether user was switched
   */
  async checkUserModeSwitch(userId) {
    if (!userId) return false;

    try {
      const comparisonValue = TESTING_MODE
        ? moment().format("YYYY-MM-DD HH:mm:ss")
        : moment().format("YYYY-MM-DD");

      if (TESTING_MODE) {
        console.log(
          "🧪 TESTING MODE: Checking user mode switch before time:",
          comparisonValue
        );
      }

      // Check if current user has a pending switch for today/now or earlier
      const { data: userProfile, error } = await supabase
        .from("profiles")
        .select("id, app_mode, pending_mode, mode_switch_date, full_name")
        .eq("id", userId)
        .not("pending_mode", "is", null)
        .not("mode_switch_date", "is", null)
        .lte("mode_switch_date", comparisonValue)
        .single();

      if (error && error.code !== "PGRST116") {
        console.error("Error checking user mode switch:", error);
        return false;
      }

      if (userProfile) {
        console.log(`🔄 Processing scheduled mode switch for current user`);
        const success = await this.executeModeSwitch(userProfile);

        if (success && userProfile.pending_mode === "pro") {
          // Handle Pro Mode setup after switch
          await this.handlePostSwitchSetup(userId, userProfile.pending_mode);
        }

        return success;
      }

      return false;
    } catch (error) {
      console.error("Error in checkUserModeSwitch:", error);
      return false;
    }
  },

  /**
   * Get current testing mode status
   * @returns {boolean} Whether testing mode is enabled
   */
  isTestingMode() {
    return TESTING_MODE;
  },

  /**
   * Get next check time based on current mode
   * @returns {string} Next check time formatted
   */
  getNextCheckTime() {
    if (TESTING_MODE) {
      return moment().add(1, "minute").format("YYYY-MM-DD HH:mm:ss");
    }
    return moment().add(1, "day").startOf("day").format("YYYY-MM-DD");
  },

  /**
   * Debug function to test mode switching immediately (testing mode only)
   * @param {string} userId - User ID to test with
   * @param {string} targetMode - Mode to switch to
   * @returns {Promise<boolean>} Success status
   */
  async testModeSwitch(userId, targetMode) {
    if (!TESTING_MODE) {
      console.warn("⚠️ Test mode switching is only available in TESTING_MODE");
      return false;
    }

    try {
      // Set switch date to now for immediate testing
      const now = moment().format("YYYY-MM-DD HH:mm:ss");

      // Update profile with immediate switch date
      const { error } = await supabase
        .from("profiles")
        .update({
          pending_mode: targetMode,
          mode_switch_date: now,
        })
        .eq("id", userId);

      if (error) {
        console.error("❌ Error setting up test mode switch:", error);
        return false;
      }

      console.log(
        `🧪 TEST: Set up mode switch to ${targetMode} for immediate execution`
      );

      // Process the switch
      return await this.checkUserModeSwitch(userId);
    } catch (error) {
      console.error("💥 Error in test mode switch:", error);
      return false;
    }
  },
};
