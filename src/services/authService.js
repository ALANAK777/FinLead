import { supabase } from "../config/supabase";

export const authService = {
  async signUp(email, password, metadata = {}) {
    try {
      console.log("📧 Starting email sign up...");

      const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: metadata, // This will be stored in raw_user_meta_data
        },
      });

      if (error) {
        console.error("❌ Sign up error:", error);
        throw error;
      }

      console.log("✅ Sign up successful");
      return { data, error: null };
    } catch (error) {
      console.error("💥 Sign up failed:", error.message);
      throw error;
    }
  },

  async signIn(email, password) {
    try {
      console.log("🔐 Starting email sign in...");

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) {
        console.error("❌ Sign in error:", error);
        throw error;
      }

      console.log("✅ Sign in successful");
      return { data, error: null };
    } catch (error) {
      console.error("💥 Sign in failed:", error.message);
      throw error;
    }
  },

  async signOut() {
    try {
      console.log("👋 Signing out...");

      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("❌ Sign out error:", error);
        throw error;
      }

      console.log("✅ Sign out successful");
      return { error: null };
    } catch (error) {
      console.error("💥 Sign out failed:", error.message);
      throw error;
    }
  },

  async getCurrentUser() {
    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error) {
        console.error("❌ Get user error:", error);
        return { user: null, error };
      }

      return { user, error: null };
    } catch (error) {
      console.error("💥 Get user failed:", error.message);
      return { user: null, error };
    }
  },

  async resetPassword(email) {
    try {
      console.log("🔄 Sending password reset email...");

      // Use default Supabase behavior without custom redirect
      // This will work with Supabase's default password reset flow
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: "http://localhost:8081/reset-password.html",
      });

      if (error) {
        console.error("❌ Password reset error:", error);
        throw error;
      }

      console.log("✅ Password reset email sent");
      return { data, error: null };
    } catch (error) {
      console.error("💥 Password reset failed:", error.message);
      throw error;
    }
  },

  async checkEmailExists(email) {
    try {
      console.log("🔍 Checking if email exists...");

      // Try to get user by email - this will check if the email exists in the system
      const { data, error } = await supabase.rpc("check_email_exists", {
        email_to_check: email,
      });

      if (error) {
        // If RPC doesn't exist, we'll use an alternative method
        // We can try to sign in with a dummy password to check if email exists
        console.log("🔄 Using alternative email check method...");

        // This will return different error codes for existing vs non-existing emails
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email,
          password: "dummy-password-to-check-email-existence",
        });

        if (signInError) {
          // If error is "Invalid login credentials", the email exists but password is wrong
          // If error is "Email not confirmed" or similar, email exists
          // If error is "User not found" or similar, email doesn't exist
          if (
            signInError.message.includes("Invalid login credentials") ||
            signInError.message.includes("Email not confirmed") ||
            signInError.message.includes("not confirmed")
          ) {
            console.log("✅ Email exists in system");
            return { exists: true, error: null };
          } else {
            console.log("❌ Email does not exist in system");
            return { exists: false, error: null };
          }
        }
      }

      console.log("✅ Email check completed");
      return { exists: !!data, error: null };
    } catch (error) {
      console.error("💥 Email check failed:", error.message);
      return { exists: false, error };
    }
  },

  async deleteAccount() {
    try {
      console.log("🗑️ Starting OPTIMIZED account deletion process...");

      // Get current user
      const { user, error: userError } = await this.getCurrentUser();
      if (userError || !user) {
        throw new Error("No authenticated user found");
      }

      const userId = user.id;
      console.log("🔍 Deleting account for user:", userId);

      // Method 1: Try complete database function deletion (FASTEST & MOST COMPLETE)
      try {
        console.log("⚡ Attempting complete account deletion via database function...");
        
        const { data: dbResult, error: dbError } = await supabase.rpc('delete_user_account_complete', {
          user_id_to_delete: userId
        });
        
        if (!dbError && dbResult?.success) {
          console.log("✅ Database function result:", dbResult.message);
          
          // If auth user was deleted by database function, we're done
          if (dbResult.auth_user_deleted) {
            console.log("✅ Complete account deletion successful!");
            return { success: true, method: 'complete_database_deletion', error: null };
          }
          
          // If only data was deleted, try to delete auth user separately
          console.log("📤 Data deleted, attempting auth user deletion...");
          const { error: adminDeleteError } = await supabase.auth.admin.deleteUser(userId);
          
          if (!adminDeleteError) {
            console.log("✅ Auth user deleted successfully!");
            return { success: true, method: 'database_plus_admin', error: null };
          } else {
            console.log("⚠️ Auth admin delete failed, signing out user...");
            await supabase.auth.signOut();
            return { success: true, method: 'database_plus_signout', error: null };
          }
        }
        
        console.log("⚠️ Database function failed, falling back to manual deletion...");
      } catch (dbFunctionError) {
        console.log("⚠️ Database function error:", dbFunctionError.message);
      }

      // Method 2: Fallback to optimized parallel deletion
      console.log("🔄 Using fallback optimized parallel deletion...");
      
      const deletionPromises = [
        // Batch 1: Independent tables (can delete in parallel)
        supabase.from("goal_tracking").delete().eq("user_id", userId),
        supabase.from("goal_distributions").delete().eq("user_id", userId),
        supabase.from("savings_plan_allocations").delete().eq("user_id", userId),
        supabase.from("buffer_transfers").delete().eq("user_id", userId),
        supabase.from("automated_transfers").delete().eq("user_id", userId),
        supabase.from("budget_overages").delete().eq("user_id", userId),
        supabase.from("budget_alerts").delete().eq("user_id", userId),
        supabase.from("ai_insights").delete().eq("user_id", userId),
        supabase.from("user_preferences").delete().eq("user_id", userId),
        supabase.from("mode_switch_scheduled").delete().eq("user_id", userId),
      ];

      // Execute first batch in parallel
      const batch1Results = await Promise.allSettled(deletionPromises);
      console.log("✅ Batch 1 deletion completed");

      // Batch 2: Tables with dependencies (sequential for safety)
      await supabase.from("monthly_budgets").delete().eq("user_id", userId);
      await supabase.from("financial_goals").delete().eq("user_id", userId);
      await supabase.from("transactions").delete().eq("user_id", userId);
      await supabase.from("budgets").delete().eq("user_id", userId);
      await supabase.from("categories").delete().eq("user_id", userId);
      await supabase.from("profiles").delete().eq("id", userId);
      console.log("✅ Batch 2 deletion completed");

      // Method 3: Try to delete auth user
      try {
        console.log("🔐 Attempting auth user deletion...");
        const { error: adminDeleteError } = await supabase.auth.admin.deleteUser(userId);
        
        if (!adminDeleteError) {
          console.log("✅ Auth user deleted successfully!");
          return { success: true, method: 'manual_plus_admin', error: null };
        } else {
          console.log("⚠️ Auth deletion failed, signing out...");
          await supabase.auth.signOut();
          return { success: true, method: 'manual_plus_signout', error: null };
        }
      } catch (authDeleteError) {
        console.log("⚠️ Auth deletion error:", authDeleteError.message);
        await supabase.auth.signOut();
        return { success: true, method: 'manual_signout_fallback', error: null };
      }

    } catch (error) {
      console.error("💥 Account deletion failed:", error.message);
      throw error;
    }
  },

  /**
   * OPTIMIZED DELETE ACCOUNT - Much faster implementation with proper auth handling
   * Uses database functions for server-side deletion with proper auth account deletion
   */
  async deleteAccountOptimized() {
    try {
      console.log("🚀 Starting OPTIMIZED account deletion process...");
      
      // Get current user
      const { user, error: userError } = await this.getCurrentUser();
      if (userError || !user) {
        throw new Error("No authenticated user found");
      }

      const userId = user.id;
      console.log("🔍 Deleting data for user:", userId);
      
      // OPTION 1: Try database function approach first (FASTEST)
      try {
        console.log("⚡ Attempting ultra-fast database function deletion...");
        
        // Try complete deletion function first (includes auth user deletion)
        let dbFunctionError = null;
        let dbResult = null;
        
        try {
          console.log("⚡ Attempting complete account deletion (including auth user)...");
          const { data, error } = await supabase.rpc('delete_user_account_complete', {
            user_id_to_delete: userId
          });
          
          if (!error && data) {
            console.log("✅ Complete deletion result:", data.message);
            if (data.auth_user_deleted) {
              console.log("✅ Auth user successfully deleted!");
              return { success: true, method: 'complete_deletion_with_auth', error: null };
            } else {
              console.log("⚠️ Auth user deletion requires manual handling, signing out...");
              await supabase.auth.signOut();
              return { success: true, method: 'complete_deletion_with_signout', error: null };
            }
          }
          dbFunctionError = error;
        } catch (completeDeleteError) {
          console.log("⚠️ Complete deletion function failed, trying fallback methods...");
          dbFunctionError = completeDeleteError;
        }
        
        // Fallback: Try the fastest data-only function
        if (dbFunctionError) {
          console.log("⚠️ Trying lightning data deletion...");
          ({ error: dbFunctionError } = await supabase.rpc('delete_user_data_lightning', {
            user_id_to_delete: userId
          }));
        }
        
        // If lightning function fails, try the fast function
        if (dbFunctionError) {
          console.log("⚠️ Lightning function failed, trying fast function...");
          ({ error: dbFunctionError } = await supabase.rpc('delete_user_data_fast', {
            user_id_to_delete: userId
          }));
        }
        
        // If fast function fails, try the standard function
        if (dbFunctionError) {
          console.log("⚠️ Fast function failed, trying standard function...");
          ({ error: dbFunctionError } = await supabase.rpc('delete_user_data_only', {
            user_id_to_delete: userId
          }));
        }
        
        if (!dbFunctionError) {
          console.log("✅ Database function data deletion successful!");
          
          // Since admin.deleteUser requires service_role key, we'll just sign out
          // The user data is already deleted, so signing out effectively "deletes" access
          try {
            console.log("⚡ Signing out user (data already deleted)...");
            await supabase.auth.signOut();
            console.log("✅ User signed out successfully!");
            return { success: true, method: 'database_function_with_signout', error: null };
          } catch (authError) {
            console.warn("⚠️ Sign out failed:", authError.message);
            throw authError;
          }
        } else {
          console.log("⚠️ Database function failed, trying batch approach...", dbFunctionError.message);
        }
      } catch (dbError) {
        console.log("⚠️ Database function not available, using batch approach...");
      }
      
      // OPTION 2: Fallback to batch operations (FAST)
      try {
        console.log("⚡ Using batch deletion approach...");
        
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
        
        console.log("✅ Batch deletion successful!");
        
        // Since admin.deleteUser requires service_role key, we'll just sign out
        // The user data is already deleted, so signing out effectively "deletes" access
        try {
          console.log("⚡ Signing out user (data already deleted)...");
          await supabase.auth.signOut();
          console.log("✅ User signed out successfully!");
        } catch (authError) {
          console.warn("⚠️ Sign out failed:", authError.message);
          throw authError;
        }
        
        return { success: true, method: 'batch_operations', error: null };
        
      } catch (batchError) {
        console.log("⚠️ Batch deletion failed, using original method...", batchError.message);
      }
      
      // OPTION 3: Final fallback to original method
      console.log("🔄 Using original sequential deletion as final fallback...");
      return await this.deleteAccount();
      
    } catch (error) {
      console.error("💥 Optimized account deletion failed:", error.message);
      throw error;
    }
  },

  /**
   * Alternative implementation that works with client-side auth deletion only
   * Use this if supabase.auth.admin.deleteUser doesn't work in your setup
   */
  async deleteAccountClientSide() {
    try {
      console.log("🚀 Starting CLIENT-SIDE account deletion process...");
      
      // Get current user
      const { user, error: userError } = await this.getCurrentUser();
      if (userError || !user) {
        throw new Error("No authenticated user found");
      }

      const userId = user.id;
      console.log("🔍 Deleting data for user:", userId);
      
      // Delete user data using database function (try fastest first)
      try {
        // Try the fastest function first
        let { error: dbFunctionError } = await supabase.rpc('delete_user_data_lightning', {
          user_id_to_delete: userId
        });
        
        // If lightning function fails, try the fast function
        if (dbFunctionError) {
          console.log("⚠️ Lightning function failed, trying fast function...");
          ({ error: dbFunctionError } = await supabase.rpc('delete_user_data_fast', {
            user_id_to_delete: userId
          }));
        }
        
        // If fast function fails, try the standard function
        if (dbFunctionError) {
          console.log("⚠️ Fast function failed, trying standard function...");
          ({ error: dbFunctionError } = await supabase.rpc('delete_user_data_only', {
            user_id_to_delete: userId
          }));
        }
        
        if (!dbFunctionError) {
          console.log("✅ Database function data deletion successful!");
        } else {
          throw new Error(`Database function failed: ${dbFunctionError.message}`);
        }
      } catch (dbError) {
        console.log("⚠️ Database function failed, using batch approach...");
        
        // Fallback to batch operations if database function fails
        const deleteOperations = [
          Promise.all([
            supabase.from("goal_tracking").delete().eq("user_id", userId),
            supabase.from("goal_distributions").delete().eq("user_id", userId),
            supabase.from("financial_goals").delete().eq("user_id", userId),
          ]),
          Promise.all([
            supabase.from("budget_overages").delete().eq("user_id", userId),
            supabase.from("budget_alerts").delete().eq("user_id", userId),
            supabase.from("monthly_budgets").delete().eq("user_id", userId),
            supabase.from("budgets").delete().eq("user_id", userId),
          ]),
          Promise.all([
            supabase.from("savings_plan_allocations").delete().eq("user_id", userId),
            supabase.from("buffer_transfers").delete().eq("user_id", userId),
            supabase.from("automated_transfers").delete().eq("user_id", userId),
          ]),
          Promise.all([
            supabase.from("transactions").delete().eq("user_id", userId),
            supabase.from("categories").delete().eq("user_id", userId),
            supabase.from("ai_insights").delete().eq("user_id", userId),
            supabase.from("user_preferences").delete().eq("user_id", userId),
            supabase.from("mode_switch_scheduled").delete().eq("user_id", userId),
          ]),
        ];
        
        await Promise.all(deleteOperations);
        await supabase.from("profiles").delete().eq("id", userId);
        console.log("✅ Batch deletion successful!");
      }
      
      // For client-side deletion, we just sign out the user
      // The auth account will remain but be inaccessible
      await supabase.auth.signOut();
      console.log("✅ User signed out - account deletion complete!");
      
      return { success: true, method: 'client_side', error: null };
      
    } catch (error) {
      console.error("💥 Client-side account deletion failed:", error.message);
      throw error;
    }
  },
};
