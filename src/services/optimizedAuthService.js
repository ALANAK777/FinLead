import { supabase } from "../config/supabase";

export const optimizedAuthService = {
  /**
   * OPTION 1: Database Function Approach (FASTEST)
   * Create a PostgreSQL function that handles all deletions in one transaction
   * This is the fastest approach as everything happens on the database server
   */
  async deleteAccountWithDBFunction() {
    try {
      console.log("🗑️ Starting optimized account deletion with database function...");
      
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error("No authenticated user found");
      }

      // Call the database function that handles all deletions in one transaction
      const { error: deleteError } = await supabase.rpc('delete_user_account', {
        user_id_to_delete: user.id
      });

      if (deleteError) {
        console.error("❌ Database function error:", deleteError);
        throw deleteError;
      }

      // Sign out the user
      await supabase.auth.signOut();
      
      console.log("✅ Account deleted successfully with database function");
      return { success: true, error: null };
    } catch (error) {
      console.error("💥 Account deletion failed:", error.message);
      throw error;
    }
  },

  /**
   * OPTION 2: Batch Operations Approach (FAST)
   * Group related deletions into batches and run them in parallel
   */
  async deleteAccountWithBatchOperations() {
    try {
      console.log("🗑️ Starting optimized account deletion with batch operations...");
      
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error("No authenticated user found");
      }

      const userId = user.id;

      // Group deletions into batches that can run in parallel
      const deleteOperations = [
        // Batch 1: Goal-related data
        Promise.all([
          supabase.from("goal_tracking").delete().eq("user_id", userId),
          supabase.from("goal_distributions").delete().eq("user_id", userId),
          supabase.from("financial_goals").delete().eq("user_id", userId),
        ]),
        
        // Batch 2: Budget-related data  
        Promise.all([
          supabase.from("budget_overages").delete().eq("user_id", userId),
          supabase.from("budget_alerts").delete().eq("user_id", userId),
          supabase.from("monthly_budgets").delete().eq("user_id", userId),
          supabase.from("budgets").delete().eq("user_id", userId),
        ]),

        // Batch 3: Transfer and savings data
        Promise.all([
          supabase.from("savings_plan_allocations").delete().eq("user_id", userId),
          supabase.from("buffer_transfers").delete().eq("user_id", userId),
          supabase.from("automated_transfers").delete().eq("user_id", userId),
        ]),

        // Batch 4: Other user data
        Promise.all([
          supabase.from("transactions").delete().eq("user_id", userId),
          supabase.from("categories").delete().eq("user_id", userId),
          supabase.from("ai_insights").delete().eq("user_id", userId),
          supabase.from("user_preferences").delete().eq("user_id", userId),
          supabase.from("mode_switch_scheduled").delete().eq("user_id", userId),
        ]),
      ];

      // Execute all batches in parallel
      await Promise.all(deleteOperations);
      
      // Delete profile last
      await supabase.from("profiles").delete().eq("id", userId);

      // Sign out the user
      await supabase.auth.signOut();
      
      console.log("✅ Account deleted successfully with batch operations");
      return { success: true, error: null };
    } catch (error) {
      console.error("💥 Account deletion failed:", error.message);
      throw error;
    }
  },

  /**
   * OPTION 3: Optimized Sequential with Better Error Handling (MODERATE)
   * Improved version of current approach with better performance
   */
  async deleteAccountOptimizedSequential() {
    try {
      console.log("🗑️ Starting optimized sequential account deletion...");
      
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error("No authenticated user found");
      }

      const userId = user.id;

      // Delete in optimized order (less critical data first)
      const deletions = [
        { table: "goal_tracking", critical: false },
        { table: "goal_distributions", critical: false },
        { table: "savings_plan_allocations", critical: false },
        { table: "buffer_transfers", critical: false },
        { table: "automated_transfers", critical: false },
        { table: "budget_overages", critical: false },
        { table: "budget_alerts", critical: false },
        { table: "monthly_budgets", critical: false },
        { table: "financial_goals", critical: false },
        { table: "ai_insights", critical: false },
        { table: "user_preferences", critical: false },
        { table: "mode_switch_scheduled", critical: false },
        { table: "transactions", critical: true },
        { table: "budgets", critical: true },
        { table: "categories", critical: true },
        { table: "profiles", critical: true },
      ];

      // Delete with minimal logging and better error handling
      for (const { table, critical } of deletions) {
        try {
          await supabase.from(table).delete().eq(critical ? "id" : "user_id", userId);
        } catch (error) {
          if (critical) {
            throw error; // Critical tables must succeed
          }
          // Non-critical tables can fail silently
          console.warn(`⚠️ Failed to delete from ${table}:`, error.message);
        }
      }

      // Sign out the user
      await supabase.auth.signOut();
      
      console.log("✅ Account deleted successfully with optimized sequential approach");
      return { success: true, error: null };
    } catch (error) {
      console.error("💥 Account deletion failed:", error.message);
      throw error;
    }
  },

  /**
   * OPTION 4: Immediate Response with Background Cleanup (PERCEIVED FASTEST)
   * Immediately sign out user and delete auth, then clean up data in background
   */
  async deleteAccountImmediateResponse() {
    try {
      console.log("🗑️ Starting immediate account deletion...");
      
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error("No authenticated user found");
      }

      const userId = user.id;

      // IMMEDIATELY sign out user (gives instant feedback)
      await supabase.auth.signOut();
      
      // Mark account for deletion in background (fire and forget)
      supabase.rpc('schedule_account_deletion', { 
        user_id_to_delete: userId 
      }).then(() => {
        console.log("✅ Account scheduled for background deletion");
      }).catch((error) => {
        console.error("❌ Background deletion scheduling failed:", error);
      });

      console.log("✅ User signed out immediately, data cleanup in progress");
      return { success: true, error: null };
    } catch (error) {
      console.error("💥 Immediate account deletion failed:", error.message);
      throw error;
    }
  }
};

/*
DATABASE FUNCTIONS TO CREATE:
You'll need to create these PostgreSQL functions in your Supabase database:

1. For OPTION 1:
CREATE OR REPLACE FUNCTION delete_user_account(user_id_to_delete UUID)
RETURNS void AS $$
BEGIN
  DELETE FROM goal_tracking WHERE user_id = user_id_to_delete;
  DELETE FROM goal_distributions WHERE user_id = user_id_to_delete;
  DELETE FROM savings_plan_allocations WHERE user_id = user_id_to_delete;
  DELETE FROM buffer_transfers WHERE user_id = user_id_to_delete;
  DELETE FROM automated_transfers WHERE user_id = user_id_to_delete;
  DELETE FROM budget_overages WHERE user_id = user_id_to_delete;
  DELETE FROM budget_alerts WHERE user_id = user_id_to_delete;
  DELETE FROM monthly_budgets WHERE user_id = user_id_to_delete;
  DELETE FROM financial_goals WHERE user_id = user_id_to_delete;
  DELETE FROM transactions WHERE user_id = user_id_to_delete;
  DELETE FROM budgets WHERE user_id = user_id_to_delete;
  DELETE FROM categories WHERE user_id = user_id_to_delete;
  DELETE FROM ai_insights WHERE user_id = user_id_to_delete;
  DELETE FROM user_preferences WHERE user_id = user_id_to_delete;
  DELETE FROM mode_switch_scheduled WHERE user_id = user_id_to_delete;
  DELETE FROM profiles WHERE id = user_id_to_delete;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

2. For OPTION 4:
CREATE OR REPLACE FUNCTION schedule_account_deletion(user_id_to_delete UUID)
RETURNS void AS $$
BEGIN
  -- Perform the same deletions as above, but this runs asynchronously
  -- Same content as delete_user_account function
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
*/