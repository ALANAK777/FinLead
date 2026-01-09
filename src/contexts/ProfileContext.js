import React, { createContext, useState, useEffect, useContext } from "react";
import { supabase } from "../config/supabase";
import { useAuth } from "./AuthContext"; // It depends on the AuthContext to know who the user is

// Create a new context for the user's profile data
const ProfileContext = createContext();

export const ProfileProvider = ({ children }) => {
  const { user } = useAuth(); // Get the authenticated user from AuthContext
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // This effect runs whenever the 'user' object changes (e.g., on login or logout)
    if (user) {
      setLoading(true);
      const fetchProfile = async () => {
        // Fetch the profile from the 'profiles' table that matches the user's ID
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single(); // We expect only one profile per user

        if (error) {
          console.error("Error fetching profile:", error.message);
        } else {
          setProfile(data);
        }
        setLoading(false);
      };
      fetchProfile();
    } else {
      // If there is no user, clear the profile data
      setProfile(null);
      setLoading(false);
    }
  }, [user]); // The dependency array ensures this runs when 'user' changes

  /**
   * Updates the user's app_mode in the database.
   * @param {'normal' | 'pro'} mode The new mode to set.
   */
  const updateAppMode = async (mode) => {
    if (!user) return; // Safety check

    // Optimistic UI update: Update the state immediately for a responsive feel
    setProfile((prev) => ({ ...prev, app_mode: mode }));

    // Then, send the update to the database
    const { error } = await supabase
      .from("profiles")
      .update({ app_mode: mode })
      .eq("id", user.id);

    if (error) {
      console.error("Error updating app mode:", error.message);
      // Here you could add logic to revert the optimistic update if the DB call fails
    }
  };

  /**
   * Updates the user's profile with provided data.
   * @param {Object} profileData The profile data to update.
   * @returns {Promise<boolean>} Success status
   */
  const updateProfile = async (profileData) => {
    if (!user) return false;

    try {
      // Optimistic UI update
      setProfile((prev) => ({ ...prev, ...profileData }));

      // Update in database
      const { error } = await supabase
        .from("profiles")
        .update(profileData)
        .eq("id", user.id);

      if (error) {
        console.error("Error updating profile:", error.message);
        // Revert optimistic update on error
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (data) setProfile(data);
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error in updateProfile:", error.message);
      return false;
    }
  };

  // The value object provided to all consumers of this context
  const value = {
    profile,
    loading,
    updateAppMode,
    updateProfile,
  };

  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  );
};

// A custom hook for easy access to the profile context
export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error("useProfile must be used within a ProfileProvider");
  }
  return context;
};
