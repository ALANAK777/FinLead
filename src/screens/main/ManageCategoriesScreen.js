import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  Alert,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useCategories } from "../../hooks/useCategories";
import ScreenWrapper from "../../components/layout/ScreenWrapper";

const COLORS = [
  "#FF6B6B",
  "#4ECDC4",
  "#45B7D1",
  "#96CEB4",
  "#FFEEAD",
  "#D4A5A5",
  "#9B59B6",
  "#3498DB",
  "#E67E22",
  "#2ECC71",
  "#F1C40F",
  "#E74C3C",
];

const ICONS = [
  "food",
  "car",
  "shopping",
  "gamepad-variant",
  "medical-bag",
  "home",
  "school",
  "cash-multiple",
  "trending-up",
  "receipt",
  "gift",
  "dumbbell",
  "face-woman",
  "alert",
  "wallet",
  "briefcase",
  "airplane",
  "book-open-variant",
  "coffee",
  "tshirt-crew",
];

// Function to get appropriate icon for category
const getCategoryIcon = (category) => {
  // If category has a specific icon saved, use it
  if (category.icon) {
    return { name: category.icon, library: "MaterialCommunityIcons" };
  }

  const name = category.name.toLowerCase();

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

const CategoryItem = ({ item, onEdit, onDelete }) => {
  const iconConfig = getCategoryIcon(item);
  const IconComponent =
    iconConfig.library === "MaterialCommunityIcons"
      ? MaterialCommunityIcons
      : Feather;

  return (
    <View style={styles.itemContainer}>
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: item.color || "#ccc" },
        ]}
      >
        <IconComponent name={iconConfig.name} size={20} color="#fff" />
      </View>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.name}</Text>
        <View style={styles.typeIndicator}>
          <Feather
            name={item.type === "income" ? "trending-up" : "trending-down"}
            size={14}
            color={item.type === "income" ? "#4ADE80" : "#F87171"}
          />
          <Text
            style={[
              styles.typeText,
              { color: item.type === "income" ? "#4ADE80" : "#F87171" },
            ]}
          >
            {item.type === "income" ? "Income" : "Expense"}
          </Text>
        </View>
      </View>
      {/* We only allow editing/deleting user-created categories */}
      {!item.is_default && (
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => onEdit(item)}
            style={styles.actionButton}
          >
            <Feather name="edit-2" size={20} color="#A78BFA" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onDelete(item)}
            style={styles.actionButton}
          >
            <Feather name="trash-2" size={20} color="#F87171" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const ManageCategoriesScreen = ({ navigation }) => {
  const { categories, loading, addCategory, deleteCategory } = useCategories();
  const [modalVisible, setModalVisible] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [selectedType, setSelectedType] = useState("expense");
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState(ICONS[0]);
  const [isAdding, setIsAdding] = useState(false);

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert("Name Required", "Please enter a name for the new category.");
      return;
    }
    setIsAdding(true);
    const result = await addCategory({
      name: newCategoryName,
      color: selectedColor,
      type: selectedType,
      icon: selectedIcon,
    });
    setIsAdding(false);
    if (result) {
      setNewCategoryName("");
      setSelectedType("expense");
      setSelectedColor(COLORS[0]);
      setSelectedIcon(ICONS[0]);
      setModalVisible(false);
    } else {
      Alert.alert("Error", "Could not add the new category.");
    }
  };

  const handleDelete = (category) => {
    Alert.alert(
      "Delete Category",
      `Are you sure you want to delete "${category.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          onPress: () => deleteCategory(category.id),
          style: "destructive",
        },
      ]
    );
  };

  const handleEdit = (category) => {
    navigation.navigate("EditCategory", { category });
  };

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Feather name="chevron-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Manage Categories</Text>
        <View style={{ width: 28 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#fff" style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <CategoryItem
              item={item}
              onDelete={handleDelete}
              onEdit={handleEdit}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <LinearGradient
          colors={["#60A5FA", "#3B82F6"]}
          style={styles.fabGradient}
        >
          <Feather name="plus" size={24} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>

      {/* Add Category Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalContainer}
        >
          <BlurView intensity={50} style={styles.modalBlur}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>New Category</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Feather name="x" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Name Input */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Category Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., Groceries"
                    placeholderTextColor="#8899A6"
                    value={newCategoryName}
                    onChangeText={setNewCategoryName}
                  />
                </View>

                {/* Type Selection */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Type</Text>
                  <View style={styles.typeButtons}>
                    <TouchableOpacity
                      style={[
                        styles.typeButton,
                        selectedType === "expense" && styles.selectedTypeButton,
                        {
                          backgroundColor:
                            selectedType === "expense"
                              ? "#EF4444"
                              : "rgba(255,255,255,0.1)",
                        },
                      ]}
                      onPress={() => setSelectedType("expense")}
                    >
                      <Feather name="trending-down" size={18} color="#fff" />
                      <Text style={styles.typeButtonText}>Expense</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.typeButton,
                        selectedType === "income" && styles.selectedTypeButton,
                        {
                          backgroundColor:
                            selectedType === "income"
                              ? "#4ADE80"
                              : "rgba(255,255,255,0.1)",
                        },
                      ]}
                      onPress={() => setSelectedType("income")}
                    >
                      <Feather name="trending-up" size={18} color="#fff" />
                      <Text style={styles.typeButtonText}>Income</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Color Selection */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Color</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.colorList}
                  >
                    {COLORS.map((color) => (
                      <TouchableOpacity
                        key={color}
                        style={[
                          styles.colorOption,
                          { backgroundColor: color },
                          selectedColor === color && styles.selectedColorOption,
                        ]}
                        onPress={() => setSelectedColor(color)}
                      >
                        {selectedColor === color && (
                          <Feather name="check" size={16} color="#fff" />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Icon Selection */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Icon</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.iconList}
                  >
                    {ICONS.map((icon) => (
                      <TouchableOpacity
                        key={icon}
                        style={[
                          styles.iconOption,
                          selectedIcon === icon && styles.selectedIconOption,
                          {
                            backgroundColor:
                              selectedIcon === icon
                                ? selectedColor
                                : "rgba(255,255,255,0.1)",
                          },
                        ]}
                        onPress={() => setSelectedIcon(icon)}
                      >
                        <MaterialCommunityIcons
                          name={icon}
                          size={24}
                          color="#fff"
                        />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </ScrollView>

              <TouchableOpacity
                style={styles.createButton}
                onPress={handleAddCategory}
                disabled={isAdding}
              >
                <LinearGradient
                  colors={["#60A5FA", "#3B82F6"]}
                  style={styles.createButtonGradient}
                >
                  {isAdding ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.createButtonText}>Create Category</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </BlurView>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    marginTop: Platform.OS === "android" ? 20 : 0,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  itemContainer: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 16,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  typeIndicator: {
    flexDirection: "row",
    alignItems: "center",
  },
  typeText: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: "500",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    padding: 8,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 8,
  },
  fab: {
    position: "absolute",
    bottom: 30,
    right: 30,
    borderRadius: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBlur: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    backgroundColor: "#1E293B",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: "85%",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    color: "#8899A6",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 12,
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 16,
    color: "#fff",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  typeButtons: {
    flexDirection: "row",
    gap: 12,
  },
  typeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  typeButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  colorList: {
    gap: 12,
    paddingRight: 20,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  selectedColorOption: {
    borderColor: "#fff",
    transform: [{ scale: 1.1 }],
  },
  iconList: {
    gap: 12,
    paddingRight: 20,
  },
  iconOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  selectedIconOption: {
    borderColor: "#fff",
    transform: [{ scale: 1.1 }],
  },
  createButton: {
    marginTop: 8,
    borderRadius: 12,
    overflow: "hidden",
  },
  createButtonGradient: {
    paddingVertical: 16,
    alignItems: "center",
  },
  createButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default ManageCategoriesScreen;
