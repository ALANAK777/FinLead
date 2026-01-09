import { useState, useEffect, useCallback } from "react";
import { Alert } from "react-native";
import { supabase } from "../config/supabase";
import { useAuth } from "../contexts/AuthContext";

export const useCategories = () => {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCategories = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .or(`user_id.eq.${user.id},user_id.is.null`);

    if (error) {
      console.error("Error fetching categories:", error.message);
    } else {
      setCategories(data);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const addCategory = async (categoryData) => {
    if (!user) return null;
    const { data, error } = await supabase
      .from("categories")
      .insert({ ...categoryData, user_id: user.id })
      .select()
      .single();

    if (error) {
      console.error("Error adding category:", error.message);
      return null;
    }

    setCategories((prev) => [...prev, data]);
    return data;
  };

  /**
   * Updates an existing category in the database.
   * @param {number} categoryId - The ID of the category to update.
   * @param {object} updatedData - The new data for the category (e.g., { name, color }).
   * @returns {Promise<object|null>} The updated category object or null on failure.
   */
  const updateCategory = async (categoryId, updatedData) => {
    const { data, error } = await supabase
      .from("categories")
      .update(updatedData)
      .eq("id", categoryId)
      .select()
      .single();

    if (error) {
      console.error("Error updating category:", error.message);
      return null;
    }

    setCategories((prev) =>
      prev.map((cat) => (cat.id === categoryId ? data : cat))
    );
    return data;
  };

  /**
   * Deletes a user-created category from the database.
   * @param {number} categoryId - The ID of the category to delete.
   * @returns {Promise<boolean>} True if successful, false otherwise.
   */
  const deleteCategory = async (categoryId) => {
    // First check if category is being used in transactions or budgets
    const { data: transactions, error: transError } = await supabase
      .from("transactions")
      .select("id")
      .eq("category_id", categoryId)
      .limit(1);

    if (transError) {
      console.error("Error checking transactions:", transError.message);
      return false;
    }

    if (transactions && transactions.length > 0) {
      Alert.alert(
        "Cannot Delete Category",
        "This category is being used by existing transactions. Please delete or reassign those transactions first before deleting the category.",
        [{ text: "OK" }]
      );
      return false;
    }

    const { data: budgets, error: budgetError } = await supabase
      .from("budgets")
      .select("id")
      .eq("category_id", categoryId)
      .limit(1);

    if (budgetError) {
      console.error("Error checking budgets:", budgetError.message);
      return false;
    }

    if (budgets && budgets.length > 0) {
      Alert.alert(
        "Cannot Delete Category",
        "This category is being used by existing budgets. Please delete those budgets first before deleting the category.",
        [{ text: "OK" }]
      );
      return false;
    }

    // If no dependencies, proceed with deletion
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", categoryId);

    if (error) {
      console.error("Error deleting category:", error.message);
      Alert.alert("Error", "Failed to delete category. Please try again.", [
        { text: "OK" },
      ]);
      return false;
    }

    setCategories((prev) => prev.filter((cat) => cat.id !== categoryId));
    return true;
  };

  return {
    categories,
    loading,
    addCategory,
    updateCategory,
    deleteCategory,
    refresh: fetchCategories,
  };
};
