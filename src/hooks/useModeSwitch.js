import { useState, useCallback } from "react";
import { supabase } from "../config/supabase";
import { useAuth } from "../contexts/AuthContext";
import { useProfile } from "../contexts/ProfileContext";
import moment from "moment";

/**
 * TESTING MODE: Set to true to use 1-minute intervals instead of month-based switching
 */
const TESTING_MODE = false;

/**
 * Hook for managing app mode switching functionality
 */
export const useModeSwitch = () => {
  const { user } = useAuth();
  const { profile, updateProfile } = useProfile();
  const [isScheduling, setIsScheduling] = useState(false);

  /**
   * Check if user can switch modes immediately (only at start of month, or always in testing mode)
   * @returns {boolean} Whether immediate switch is allowed
   */
  const canSwitchImmediately = () => {
    if (TESTING_MODE) {
      // In testing mode, allow immediate switch always
      console.log("🧪 TESTING MODE: Allowing immediate mode switch");
      return true;
    }

    const today = moment();
    const startOfMonth = moment().startOf("month");

    // Allow immediate switch only on the first day of the month
    return today.isSame(startOfMonth, "day");
  };

  /**
   * Get the next available switch date (first of next month, or 1 minute from now in testing mode)
   * @returns {string} ISO date string
   */
  const getNextSwitchDate = () => {
    if (TESTING_MODE) {
      // In testing mode, schedule switch for 1 minute from now
      const testSwitchDate = moment()
        .add(1, "minute")
        .format("YYYY-MM-DD HH:mm:ss");
      console.log(
        "🧪 TESTING MODE: Next switch date set to 1 minute from now:",
        testSwitchDate
      );
      return testSwitchDate;
    }

    return moment().add(1, "month").startOf("month").format("YYYY-MM-DD");
  };

  /**
   * Schedule a mode switch for the first of next month
   * @param {string} targetMode - The mode to switch to ('normal', 'pro')
   * @returns {Promise<boolean>} Success status
   */
  const scheduleModeSwitch = async (targetMode) => {
    if (!user || !profile) return false;

    setIsScheduling(true);

    try {
      const switchDate = getNextSwitchDate();
      const currentMode = profile.app_mode;

      console.log("🔍 Debug - Scheduling mode switch with values:", {
        user_id: user.id,
        current_mode: currentMode,
        target_mode: targetMode,
        switch_date: switchDate,
      });

      // First, try to insert into the scheduled table
      const { error: scheduleError } = await supabase
        .from("mode_switch_scheduled")
        .insert({
          user_id: user.id,
          current_mode: currentMode,
          target_mode: targetMode,
          switch_date: switchDate,
        });

      if (scheduleError) {
        console.error("Error inserting scheduled switch:", scheduleError);
        throw new Error(
          `Failed to schedule mode switch: ${scheduleError.message}`
        );
      }

      // Only update profile if the schedule insert was successful
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          pending_mode: targetMode,
          mode_switch_date: switchDate,
        })
        .eq("id", user.id);

      if (profileError) {
        console.error("Error updating profile:", profileError);

        // Rollback: Remove the scheduled switch we just created
        await supabase
          .from("mode_switch_scheduled")
          .delete()
          .eq("user_id", user.id)
          .eq("target_mode", targetMode);

        throw new Error(`Failed to update profile: ${profileError.message}`);
      }

      // Update local profile state only after both operations succeed
      await updateProfile({
        pending_mode: targetMode,
        mode_switch_date: switchDate,
      });

      console.log(
        `✅ Successfully scheduled mode switch to ${targetMode} for ${switchDate}`
      );
      return true;
    } catch (error) {
      console.error("Error scheduling mode switch:", error.message);
      return false;
    } finally {
      setIsScheduling(false);
    }
  };

  /**
   * Cancel a scheduled mode switch
   * @returns {Promise<boolean>} Success status
   */
  const cancelScheduledSwitch = async () => {
    if (!user) return false;

    try {
      // Remove scheduled switch record first
      const { error: scheduleError } = await supabase
        .from("mode_switch_scheduled")
        .delete()
        .eq("user_id", user.id);

      if (scheduleError) {
        console.error("Error removing scheduled switch:", scheduleError);
        // Don't throw here, as the profile still needs to be updated
      }

      // Update user profile to remove pending switch
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          pending_mode: null,
          mode_switch_date: null,
        })
        .eq("id", user.id);

      if (profileError) {
        console.error("Error updating profile:", profileError);
        throw new Error(
          `Failed to cancel scheduled switch: ${profileError.message}`
        );
      }

      // Update local profile state
      await updateProfile({
        pending_mode: null,
        mode_switch_date: null,
      });

      console.log("✅ Successfully cancelled scheduled mode switch");
      return true;
    } catch (error) {
      console.error("Error canceling scheduled switch:", error.message);
      return false;
    }
  };

  /**
   * Perform immediate mode switch (only allowed on first of month)
   * @param {string} targetMode - The mode to switch to
   * @returns {Promise<boolean>} Success status
   */
  const switchModeImmediately = async (targetMode) => {
    if (!user || !canSwitchImmediately()) return false;

    try {
      // Update user profile immediately
      const { error } = await supabase
        .from("profiles")
        .update({
          app_mode: targetMode,
          pending_mode: null,
          mode_switch_date: null,
        })
        .eq("id", user.id);

      if (error) throw error;

      // Update local profile state
      await updateProfile({
        app_mode: targetMode,
        pending_mode: null,
        mode_switch_date: null,
      });

      return true;
    } catch (error) {
      console.error("Error switching mode immediately:", error.message);
      return false;
    }
  };

  /**
   * Check and fix data consistency between profiles and mode_switch_scheduled tables
   * @returns {Promise<boolean>} Whether any fixes were applied
   */
  const checkDataConsistency = async () => {
    if (!user || !profile) return false;

    try {
      // Check if profile has pending switch data
      const hasPendingInProfile = !!(
        profile.pending_mode && profile.mode_switch_date
      );

      // Check if there's a corresponding record in mode_switch_scheduled
      const { data: scheduledRecord, error } = await supabase
        .from("mode_switch_scheduled")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") {
        console.error("Error checking scheduled switch:", error);
        return false;
      }

      const hasScheduledRecord = !!scheduledRecord;

      // Case 1: Profile has pending data but no scheduled record
      if (hasPendingInProfile && !hasScheduledRecord) {
        console.log(
          "🔧 Fixing inconsistency: Creating missing scheduled record"
        );

        const { error: insertError } = await supabase
          .from("mode_switch_scheduled")
          .insert({
            user_id: user.id,
            current_mode: profile.app_mode,
            target_mode: profile.pending_mode,
            switch_date: profile.mode_switch_date,
          });

        if (insertError) {
          console.error(
            "Failed to create scheduled record, clearing profile data:",
            insertError
          );
          // Clear the profile data if we can't create the schedule
          await updateProfile({
            pending_mode: null,
            mode_switch_date: null,
          });
        }
        return true;
      }

      // Case 2: Scheduled record exists but profile has no pending data
      if (hasScheduledRecord && !hasPendingInProfile) {
        console.log(
          "🔧 Fixing inconsistency: Updating profile with scheduled data"
        );

        await updateProfile({
          pending_mode: scheduledRecord.target_mode,
          mode_switch_date: scheduledRecord.switch_date,
        });
        return true;
      }

      // Case 3: Both exist but data doesn't match
      if (hasPendingInProfile && hasScheduledRecord) {
        if (
          profile.pending_mode !== scheduledRecord.target_mode ||
          profile.mode_switch_date !== scheduledRecord.switch_date
        ) {
          console.log("🔧 Fixing inconsistency: Syncing mismatched data");

          // Use the scheduled record as the source of truth
          await updateProfile({
            pending_mode: scheduledRecord.target_mode,
            mode_switch_date: scheduledRecord.switch_date,
          });
          return true;
        }
      }

      console.log("✅ Data consistency check passed");
      return false;
    } catch (error) {
      console.error("Error in data consistency check:", error);
      return false;
    }
  };

  /**
   * Get mode switch status and information
   * @returns {Object} Mode switch status information
   */
  const getModeSwitchStatus = () => {
    if (!profile) {
      return {
        canSwitchNow: false,
        hasPendingSwitch: false,
        pendingMode: null,
        switchDate: null,
        nextAvailableDate: getNextSwitchDate(),
        currentMode: "normal",
      };
    }

    return {
      canSwitchNow: canSwitchImmediately(),
      hasPendingSwitch: !!profile.pending_mode,
      pendingMode: profile.pending_mode,
      switchDate: profile.mode_switch_date,
      nextAvailableDate: getNextSwitchDate(),
      currentMode: profile.app_mode || "normal",
    };
  };

  /**
   * Check if switching to a specific mode is valid
   * @param {string} targetMode - The target mode
   * @returns {Object} Validation result
   */
  const validateModeSwitch = (targetMode) => {
    const currentMode = profile?.app_mode || "normal";
    const status = getModeSwitchStatus();

    // Can't switch to the same mode
    if (currentMode === targetMode) {
      return {
        isValid: false,
        reason: "You're already in this mode",
      };
    }

    // Check if there's already a pending switch to the same mode
    if (status.hasPendingSwitch && status.pendingMode === targetMode) {
      return {
        isValid: false,
        reason: `Already scheduled to switch to ${targetMode} mode on ${moment(
          status.switchDate
        ).format("MMMM D, YYYY")}`,
      };
    }

    // Validate mode progression rules
    const validModes = ["normal", "pro"];
    if (!validModes.includes(targetMode)) {
      return {
        isValid: false,
        reason: "Invalid mode selected",
      };
    }

    return {
      isValid: true,
      reason: null,
    };
  };

  /**
   * Get user-friendly mode names
   * @param {string} mode - The mode key
   * @returns {string} User-friendly name
   */
  const getModeName = (mode) => {
    const modeNames = {
      normal: "Normal Mode",
      pro: "Pro Mode",
    };
    return modeNames[mode] || mode;
  };

  /**
   * Get mode description
   * @param {string} mode - The mode key
   * @returns {string} Mode description
   */
  const getModeDescription = (mode) => {
    const descriptions = {
      normal: "Simple expense tracking with AI-powered insights",
      pro: "Complete financial management with budgeting, savings goals, and automatic fund transfers",
    };
    return descriptions[mode] || "";
  };

  /**
   * Clear all scheduled mode switch data (for debugging/cleanup)
   * @returns {Promise<boolean>} Success status
   */
  const clearAllScheduledData = async () => {
    if (!user) return false;

    try {
      console.log("🧹 Clearing all scheduled mode switch data");

      // Remove all scheduled switch records for this user
      const { error: scheduleError } = await supabase
        .from("mode_switch_scheduled")
        .delete()
        .eq("user_id", user.id);

      if (scheduleError) {
        console.error("Error clearing scheduled switches:", scheduleError);
      }

      // Clear pending mode data from profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          pending_mode: null,
          mode_switch_date: null,
        })
        .eq("id", user.id);

      if (profileError) {
        console.error("Error clearing profile pending data:", profileError);
        throw profileError;
      }

      // Update local profile state
      await updateProfile({
        pending_mode: null,
        mode_switch_date: null,
      });

      console.log("✅ Successfully cleared all scheduled mode switch data");
      return true;
    } catch (error) {
      console.error("Error clearing scheduled data:", error);
      return false;
    }
  };

  /**
   * Get testing mode status
   * @returns {boolean} Whether testing mode is enabled
   */
  const isTestingMode = () => {
    return TESTING_MODE;
  };

  /**
   * Test function: Schedule immediate mode switch (testing mode only)
   * @param {string} targetMode - Mode to switch to
   * @returns {Promise<boolean>} Success status
   */
  const scheduleImmediateSwitch = async (targetMode) => {
    if (!TESTING_MODE) {
      console.warn("⚠️ Immediate scheduling is only available in TESTING_MODE");
      return false;
    }

    if (!user || !profile) return false;

    setIsScheduling(true);

    try {
      // Set switch date to 30 seconds from now for immediate testing
      const switchDate = moment()
        .add(30, "seconds")
        .format("YYYY-MM-DD HH:mm:ss");
      const currentMode = profile.app_mode;

      console.log("🧪 TEST: Scheduling immediate mode switch with values:", {
        user_id: user.id,
        current_mode: currentMode,
        target_mode: targetMode,
        switch_date: switchDate,
      });

      // Update profile directly for testing
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          pending_mode: targetMode,
          mode_switch_date: switchDate,
        })
        .eq("id", user.id);

      if (profileError) {
        console.error("Error updating profile for test:", profileError);
        throw new Error(
          `Failed to schedule test switch: ${profileError.message}`
        );
      }

      // Update local profile state
      await updateProfile({
        pending_mode: targetMode,
        mode_switch_date: switchDate,
      });

      console.log(
        `🧪 TEST: Successfully scheduled immediate mode switch to ${targetMode} for ${switchDate}`
      );
      return true;
    } catch (error) {
      console.error("Error scheduling immediate switch:", error.message);
      return false;
    } finally {
      setIsScheduling(false);
    }
  };

  return {
    isScheduling,
    canSwitchImmediately,
    getNextSwitchDate,
    scheduleModeSwitch,
    cancelScheduledSwitch,
    switchModeImmediately,
    getModeSwitchStatus,
    validateModeSwitch,
    getModeName,
    getModeDescription,
    checkDataConsistency,
    clearAllScheduledData,
    isTestingMode,
    scheduleImmediateSwitch,
  };
};
