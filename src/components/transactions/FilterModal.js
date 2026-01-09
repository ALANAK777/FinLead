import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from "react-native";
import Modal from "react-native-modal";
import { Feather } from "@expo/vector-icons";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import moment from "moment";
import { useCategories } from "../../hooks/useCategories";

const FilterModal = ({ isVisible, onClose, onApply }) => {
  const { categories } = useCategories();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [pickerMode, setPickerMode] = useState("start");

  const showDatePicker = (mode) => {
    setPickerMode(mode);
    setDatePickerVisibility(true);
  };

  const handleConfirmDate = (date) => {
    if (pickerMode === "start") setStartDate(date);
    else setEndDate(date);
    setDatePickerVisibility(false);
  };

  const handleApply = () => {
    onApply({
      categoryId: selectedCategory,
      minAmount: minAmount || null,
      maxAmount: maxAmount || null,
      startDate,
      endDate,
    });
  };

  const handleReset = () => {
    setSelectedCategory(null);
    setMinAmount("");
    setMaxAmount("");
    setStartDate(null);
    setEndDate(null);
    onApply({}); // Apply empty filters to reset
  };

  return (
    <Modal
      isVisible={isVisible}
      onSwipeComplete={onClose}
      swipeDirection={["down"]}
      style={styles.modal}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Filter Transactions</Text>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <ScrollView>
          <Text style={styles.label}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.chip,
                  selectedCategory === cat.id && styles.activeChip,
                ]}
                onPress={() => {
                  // Toggle behavior: if already selected, deselect it
                  if (selectedCategory === cat.id) {
                    setSelectedCategory(null);
                  } else {
                    setSelectedCategory(cat.id);
                  }
                }}
              >
                <Text style={styles.chipText}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Amount Range</Text>
          <View style={styles.amountRangeContainer}>
            <TextInput
              style={styles.amountInput}
              placeholder="Min"
              placeholderTextColor="#8899A6"
              value={minAmount}
              onChangeText={setMinAmount}
              keyboardType="numeric"
            />
            <TextInput
              style={styles.amountInput}
              placeholder="Max"
              placeholderTextColor="#8899A6"
              value={maxAmount}
              onChangeText={setMaxAmount}
              keyboardType="numeric"
            />
          </View>

          <Text style={styles.label}>Date Range</Text>
          <View style={styles.amountRangeContainer}>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => showDatePicker("start")}
            >
              <Text style={styles.dateText}>
                {startDate
                  ? moment(startDate).format("DD MMM YY")
                  : "Start Date"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => showDatePicker("end")}
            >
              <Text style={styles.dateText}>
                {endDate ? moment(endDate).format("DD MMM YY") : "End Date"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
            <Text style={styles.applyButtonText}>Reset</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
            <Text style={styles.applyButtonText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>

        <DateTimePickerModal
          isVisible={isDatePickerVisible}
          mode="date"
          onConfirm={handleConfirmDate}
          onCancel={() => setDatePickerVisibility(false)}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: { justifyContent: "flex-end", margin: 0 },
  content: {
    backgroundColor: "#1E2A38",
    padding: 22,
    borderTopRightRadius: 17,
    borderTopLeftRadius: 17,
    height: "70%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  label: { color: "#ccc", fontSize: 16, marginBottom: 10, marginTop: 20 },
  chip: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginHorizontal: 5,
  },
  activeChip: { backgroundColor: "#00AFFF" },
  chipText: { color: "#fff" },
  amountRangeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  amountInput: {
    backgroundColor: "rgba(255,255,255,0.1)",
    color: "#fff",
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    width: "48%",
  },
  dateButton: {
    backgroundColor: "rgba(255,255,255,0.1)",
    padding: 15,
    borderRadius: 10,
    width: "48%",
    alignItems: "center",
  },
  dateText: { color: "#fff" },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 20,
  },
  resetButton: {
    backgroundColor: "#8899A6",
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
    width: "48%",
  },
  applyButton: {
    backgroundColor: "#007BFF",
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
    width: "48%",
  },
  applyButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
});

export default FilterModal;
