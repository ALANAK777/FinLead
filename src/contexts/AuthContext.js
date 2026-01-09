import React, {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../config/supabase";
import { authService } from "../services/authService";
import { autoModeSwitchService } from "../services/autoModeSwitchService";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (user) => {
    if (!user) return null;

    // Check and process any scheduled mode switches for this user
    await autoModeSwitchService.checkUserModeSwitch(user.id);

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    return profile;
  }, []);

  useEffect(() => {
    const fetchSessionAndProfile = async () => {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();
      setSession(currentSession);

      if (currentSession?.user) {
        const profile = await fetchProfile(currentSession.user);
        setUserProfile(profile);
      }
      setLoading(false);
    };

    fetchSessionAndProfile();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      console.log(
        "🔄 Auth state changed:",
        event,
        newSession?.user ? "User logged in" : "User logged out"
      );

      setSession(newSession);
      if (newSession?.user) {
        console.log("👤 User authenticated, fetching profile...");
        const profile = await fetchProfile(newSession.user);
        setUserProfile(profile);
        console.log(
          "✅ Profile fetched:",
          profile ? "Success" : "No profile found"
        );
      } else {
        console.log("👋 User signed out, clearing profile");
        setUserProfile(null);
      }
      if (loading) setLoading(false);
    });

    // The cleanup function now correctly calls unsubscribe on the 'subscription' object.
    return () => {
      subscription?.unsubscribe();
    };
    // --- END OF CORRECTION ---
  }, [fetchProfile, loading]);

  const refreshUserProfile = useCallback(async () => {
    if (session?.user) {
      const profile = await fetchProfile(session.user);
      setUserProfile(profile);
    }
  }, [session, fetchProfile]);

  const signUp = async (email, password, metadata = {}) => {
    try {
      console.log("🔄 Starting email sign up...");

      const result = await authService.signUp(email, password, metadata);

      console.log("✅ Sign up completed successfully");
      return result;
    } catch (error) {
      console.error("💥 Sign up failed:", error);
      throw error;
    }
  };

  const signIn = async (email, password) => {
    try {
      console.log("🔄 Starting email sign in...");

      const result = await authService.signIn(email, password);

      console.log("✅ Sign in completed successfully");
      return result;
    } catch (error) {
      console.error("💥 Sign in failed:", error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      console.log("🔄 Starting sign out...");
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("❌ Sign out error:", error.message);
        throw error;
      }

      console.log("✅ Successfully signed out");
      setSession(null);
      setUserProfile(null);
    } catch (error) {
      console.error("💥 Unexpected error during sign out:", error);
      throw error;
    }
  };

  // Reset everything including onboarding
  const resetApp = async () => {
    try {
      console.log("🔄 Resetting app completely...");

      // Sign out first
      await supabase.auth.signOut();

      // Clear AsyncStorage
      await AsyncStorage.clear();

      // Reset states
      setSession(null);
      setUserProfile(null);

      console.log("✅ App reset complete - restart app to see login screen");
    } catch (error) {
      console.error("💥 Error resetting app:", error);
    }
  };

  const resetPassword = async (email) => {
    try {
      console.log("🔄 Starting password reset...");

      const result = await authService.resetPassword(email);

      console.log("✅ Password reset email sent successfully");
      return result;
    } catch (error) {
      console.error("💥 Password reset failed:", error);
      throw error;
    }
  };

  const checkEmailExists = async (email) => {
    try {
      console.log("🔍 Checking if email exists...");

      const result = await authService.checkEmailExists(email);

      console.log("✅ Email check completed");
      return result;
    } catch (error) {
      console.error("💥 Email check failed:", error);
      throw error;
    }
  };

  const deleteAccount = async () => {
    try {
      console.log("🗑️ Starting account deletion process...");

      // Delete account using optimized auth service method
      const result = await authService.deleteAccountOptimized();

      console.log("✅ Account deletion completed successfully");

      // Clear local state and storage
      await AsyncStorage.clear();
      setSession(null);
      setUserProfile(null);

      return result;
    } catch (error) {
      console.error("💥 Account deletion failed:", error);
      throw error;
    }
  };

  const value = {
    session,
    user: session?.user,
    userProfile,
    loading,
    refreshUserProfile,
    signUp,
    signIn,
    signOut,
    resetApp,
    resetPassword,
    checkEmailExists,
    deleteAccount,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
