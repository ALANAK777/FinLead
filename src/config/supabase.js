import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import Environment from "./environment";

// Use environment-specific configuration
const { SUPABASE_URL, SUPABASE_ANON_KEY, IS_PRODUCTION } = Environment;

// This check ensures that the app doesn't run without the necessary credentials.
// It's a good practice to fail early if the configuration is missing.
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  const message = IS_PRODUCTION 
    ? "Supabase credentials are missing in production environment."
    : "Supabase URL or Anon Key is missing. Check your .env file.";
  throw new Error(message);
}

// Initialize the Supabase client.
// We provide a custom storage adapter using AsyncStorage. This allows Supabase
// to securely persist the user's session (their login state) on the device,
// so they don't have to log in every time they open the app.
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // Disable for mobile - we handle manually
  },
});
