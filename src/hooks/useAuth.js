import { useContext } from "react";
// The actual AuthContext is created in the context file.
// This hook is just a shortcut to use it.
import { AuthContext } from "../contexts/AuthContext";

/**
 * A custom hook that provides a convenient, shorthand way to access the authentication context.
 * It ensures that the hook is used within a component tree that has an AuthProvider.
 * @returns {object} The authentication context value.
 */
export const useAuth = () => {
  const context = useContext(AuthContext);

  // This check is a safeguard. If a component tries to use this hook without being
  // wrapped in an AuthProvider, it will throw a clear error, making debugging easier.
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
