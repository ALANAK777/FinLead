import { useContext } from "react";
// The ProfileContext is created in its own file.
// This hook is a shortcut to access it.
import { ProfileContext } from "../contexts/ProfileContext";

/**
 * A custom hook for easy access to the user profile context.
 * It ensures that any component using this hook is a descendant of ProfileProvider.
 * @returns {object} The profile context value, including the profile data and update functions.
 */
export const useProfile = () => {
  const context = useContext(ProfileContext);

  // Similar to useAuth, this check prevents improper use of the hook.
  if (context === undefined) {
    throw new Error("useProfile must be used within a ProfileProvider");
  }

  return context;
};
