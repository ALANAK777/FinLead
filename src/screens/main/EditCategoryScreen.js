import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useCategories } from "../../hooks/useCategories";

// Function to get appropriate icon for category
const getCategoryIcon = (categoryName) => {
  const name = categoryName.toLowerCase();

  // Food & Dining
  if (
    name.includes("food") ||
    name.includes("restaurant") ||
    name.includes("dining") ||
    name.includes("lunch") ||
    name.includes("breakfast") ||
    name.includes("dinner") ||
    name.includes("snack") ||
    name.includes("coffee") ||
    name.includes("cafe")
  ) {
    return { name: "food", library: "MaterialCommunityIcons" };
  }

  // Transportation
  if (
    name.includes("transport") ||
    name.includes("fuel") ||
    name.includes("gas") ||
    name.includes("car") ||
    name.includes("taxi") ||
    name.includes("uber") ||
    name.includes("bus") ||
    name.includes("train") ||
    name.includes("travel")
  ) {
    return { name: "car", library: "MaterialCommunityIcons" };
  }

  // Shopping
  if (
    name.includes("shopping") ||
    name.includes("clothes") ||
    name.includes("clothing") ||
    name.includes("grocery") ||
    name.includes("groceries") ||
    name.includes("market")
  ) {
    return { name: "shopping", library: "MaterialCommunityIcons" };
  }

  // Entertainment
  if (
    name.includes("entertainment") ||
    name.includes("movie") ||
    name.includes("game") ||
    name.includes("fun") ||
    name.includes("party") ||
    name.includes("music") ||
    name.includes("concert") ||
    name.includes("netflix") ||
    name.includes("streaming")
  ) {
    return { name: "gamepad-variant", library: "MaterialCommunityIcons" };
  }

  // Health & Medical
  if (
    name.includes("health") ||
    name.includes("medical") ||
    name.includes("doctor") ||
    name.includes("hospital") ||
    name.includes("medicine") ||
    name.includes("pharmacy")
  ) {
    return { name: "medical-bag", library: "MaterialCommunityIcons" };
  }

  // Home & Utilities
  if (
    name.includes("home") ||
    name.includes("rent") ||
    name.includes("utility") ||
    name.includes("utilities") ||
    name.includes("electricity") ||
    name.includes("water") ||
    name.includes("internet") ||
    name.includes("phone") ||
    name.includes("maintenance")
  ) {
    return { name: "home", library: "MaterialCommunityIcons" };
  }

  // Education
  if (
    name.includes("education") ||
    name.includes("school") ||
    name.includes("course") ||
    name.includes("book") ||
    name.includes("study") ||
    name.includes("fee") ||
    name.includes("tuition") ||
    name.includes("learning")
  ) {
    return { name: "school", library: "MaterialCommunityIcons" };
  }

  // Salary & Income
  if (
    name.includes("salary") ||
    name.includes("income") ||
    name.includes("wages") ||
    name.includes("bonus") ||
    name.includes("freelance") ||
    name.includes("job")
  ) {
    return { name: "cash-multiple", library: "MaterialCommunityIcons" };
  }

  // Investment & Business
  if (
    name.includes("investment") ||
    name.includes("stock") ||
    name.includes("business") ||
    name.includes("dividend") ||
    name.includes("profit") ||
    name.includes("trading")
  ) {
    return { name: "trending-up", library: "MaterialCommunityIcons" };
  }

  // Bills & Payments
  if (
    name.includes("bill") ||
    name.includes("payment") ||
    name.includes("subscription") ||
    name.includes("insurance") ||
    name.includes("loan") ||
    name.includes("emi")
  ) {
    return { name: "receipt", library: "MaterialCommunityIcons" };
  }

  // Gift & Charity
  if (
    name.includes("gift") ||
    name.includes("charity") ||
    name.includes("donation") ||
    name.includes("tip") ||
    name.includes("present")
  ) {
    return { name: "gift", library: "MaterialCommunityIcons" };
  }

  // Fitness & Sports
  if (
    name.includes("fitness") ||
    name.includes("gym") ||
    name.includes("sport") ||
    name.includes("exercise") ||
    name.includes("workout")
  ) {
    return { name: "dumbbell", library: "MaterialCommunityIcons" };
  }

  // Beauty & Personal Care
  if (
    name.includes("beauty") ||
    name.includes("cosmetic") ||
    name.includes("skincare") ||
    name.includes("haircut") ||
    name.includes("salon") ||
    name.includes("personal")
  ) {
    return { name: "face-woman", library: "MaterialCommunityIcons" };
  }

  // Emergency & Unexpected
  if (
    name.includes("emergency") ||
    name.includes("unexpected") ||
    name.includes("urgent") ||
    name.includes("accident")
  ) {
    return { name: "alert", library: "MaterialCommunityIcons" };
  }

  // Default icons based on transaction type context
  return { name: "wallet", library: "MaterialCommunityIcons" };
};

// A simple color palette for the user to choose from
const COLOR_OPTIONS = [
  "#FF6347",
  "#1E90FF",
  "#FFD700",
  "#32CD32",
  "#9370DB",
  "#F08080",
  "#20B2AA",
  "#8899A6",
];

const EditCategoryScreen = ({ route, navigation }) => {
  const { category } = route.params; // Get the category passed from the previous screen
  const [name, setName] = useState(category.name);
  const [color, setColor] = useState(category.color);
  const [type, setType] = useState(category.type || "expense"); // Default to expense if no type exists
  const [loading, setLoading] = useState(false);
  const { updateCategory } = useCategories();

  const handleUpdate = async () => {
    if (!name.trim()) {
      Alert.alert("Name Required", "Category name cannot be empty.");
      return;
    }
    setLoading(true);
    const result = await updateCategory(category.id, { name, color, type });
    setLoading(false);

    if (result) {
      navigation.goBack();
    } else {
      Alert.alert("Error", "Could not update the category.");
    }
  };

  // Get the icon for preview
  const iconConfig = getCategoryIcon(name);
  const IconComponent =
    iconConfig.library === "MaterialCommunityIcons"
      ? MaterialCommunityIcons
      : Feather;

  return (
    <LinearGradient colors={["#071B26", "#09203F"]} style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Feather name="x" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Category</Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={styles.formContainer}>
          <Text style={styles.label}>Category Name</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} />

          {/* Category Preview */}
          <Text style={styles.label}>Preview</Text>
          <View style={styles.previewContainer}>
            <View style={[styles.previewIcon, { backgroundColor: color }]}>
              <IconComponent name={iconConfig.name} size={24} color="#fff" />
            </View>
            <View style={styles.previewInfo}>
              <Text style={styles.previewName}>{name || "Category Name"}</Text>
              <View style={styles.previewTypeIndicator}>
                <Feather
                  name={type === "income" ? "trending-up" : "trending-down"}
                  size={14}
                  color={type === "income" ? "#4ADE80" : "#F87171"}
                />
                <Text
                  style={[
                    styles.previewTypeText,
                    { color: type === "income" ? "#4ADE80" : "#F87171" },
                  ]}
                >
                  {type === "income" ? "Income" : "Expense"}
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.label}>Category Type</Text>
          <View style={styles.typeButtons}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                type === "expense" && styles.selectedTypeButton,
              ]}
              onPress={() => setType("expense")}
            >
              <Feather
                name="trending-down"
                size={20}
                color={type === "expense" ? "#fff" : "#8899A6"}
              />
              <Text
                style={[
                  styles.typeButtonText,
                  type === "expense" && styles.selectedTypeButtonText,
                ]}
              >
                Expense
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeButton,
                type === "income" && styles.selectedTypeButton,
              ]}
              onPress={() => setType("income")}
            >
              <Feather
                name="trending-up"
                size={20}
                color={type === "income" ? "#fff" : "#8899A6"}
              />
              <Text
                style={[
                  styles.typeButtonText,
                  type === "income" && styles.selectedTypeButtonText,
                ]}
              >
                Income
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Category Color</Text>
          <View style={styles.colorGrid}>
            {COLOR_OPTIONS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorOption,
                  { backgroundColor: c },
                  color === c && styles.selectedColor,
                ]}
                onPress={() => setColor(c)}
              >
                {color === c && <Feather name="check" size={24} color="#fff" />}
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleUpdate}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  formContainer: { padding: 20 },
  label: { color: "#ccc", fontSize: 16, marginBottom: 10, marginTop: 20 },
  previewContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  previewIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  previewInfo: {
    flex: 1,
  },
  previewName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  previewTypeIndicator: {
    flexDirection: "row",
    alignItems: "center",
  },
  previewTypeText: {
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 6,
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.1)",
    color: "#fff",
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
  },
  typeButtons: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  typeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 10,
    padding: 12,
    borderWidth: 2,
    borderColor: "transparent",
  },
  selectedTypeButton: {
    backgroundColor: "#007BFF",
    borderColor: "#007BFF",
  },
  typeButtonText: {
    color: "#8899A6",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },
  selectedTypeButtonText: {
    color: "#fff",
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  colorOption: {
    width: 60,
    height: 60,
    borderRadius: 30,
    margin: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  selectedColor: {
    borderWidth: 3,
    borderColor: "#fff",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    borderTopColor: "rgba(255,255,255,0.1)",
    borderTopWidth: 1,
    backgroundColor: "#09203F",
  },
  saveButton: {
    backgroundColor: "#007BFF",
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
  },
  saveButtonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});

export default EditCategoryScreen;
