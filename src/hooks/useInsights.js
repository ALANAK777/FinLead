import { useState, useEffect, useCallback } from "react";
import { supabase } from "../config/supabase";
import { useAuth } from "../contexts/AuthContext";

/**
 * A custom hook for fetching AI-generated insights from the database.
 * @returns {object} An object containing insights and loading state.
 */
export const useInsights = () => {
  const { user } = useAuth();
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchInsights = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Fetch insights for the current user, ordered by creation date.
    const { data, error } = await supabase
      .from("ai_insights")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching AI insights:", error.message);
    } else {
      setInsights(data);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  // In a real application, you would have a backend process (like a Supabase Edge Function)
  // that runs periodically, analyzes user data, and populates the 'ai_insights' table.
  // This hook would then simply read from that table.

  return { insights, loading, refresh: fetchInsights };
};
