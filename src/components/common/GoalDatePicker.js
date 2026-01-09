import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import moment from "moment";

const GoalDatePicker = ({ 
  value, 
  onDateChange, 
  placeholder = "Select target date",
  style 
}) => {
  const [showModal, setShowModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Preset options with calculations
  const presetOptions = [
    {
      id: "1m",
      label: "1 Month",
      icon: "calendar-clock",
      description: "Short-term goal",
      getValue: () => moment().add(1, "month").format("YYYY-MM-DD")
    },
    {
      id: "3m",
      label: "3 Months",
      icon: "calendar-range",
      description: "Quick achievement",
      getValue: () => moment().add(3, "months").format("YYYY-MM-DD")
    },
    {
      id: "6m",
      label: "6 Months",
      icon: "calendar-check",
      description: "Medium-term plan",
      getValue: () => moment().add(6, "months").format("YYYY-MM-DD")
    },
    {
      id: "1y",
      label: "1 Year",
      icon: "calendar-star",
      description: "Long-term goal",
      getValue: () => moment().add(1, "year").format("YYYY-MM-DD")
    }
  ];

  const handlePresetSelect = (preset) => {
    const date = preset.getValue();
    onDateChange(date);
    setShowModal(false);
  };

  const handleCustomDate = () => {
    setShowModal(false);
    setShowDatePicker(true);
  };

  const handleDateConfirm = (selectedDate) => {
    setShowDatePicker(false);
    const formattedDate = moment(selectedDate).format("YYYY-MM-DD");
    onDateChange(formattedDate);
  };

  const handleDateCancel = () => {
    setShowDatePicker(false);
  };

  const formatDisplayDate = (dateString) => {
    if (!dateString) return placeholder;
    return moment(dateString).format("MMM DD, YYYY");
  };

  const getTimeToGoal = (dateString) => {
    if (!dateString) return "";
    const now = moment();
    const target = moment(dateString);
    const months = target.diff(now, 'months');
    const days = target.diff(now, 'days');
    
    if (months >= 12) {
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;
      return `${years}y ${remainingMonths}m`;
    } else if (months > 0) {
      return `${months}m`;
    } else if (days > 0) {
      return `${days}d`;
    } else {
      return "Today";
    }
  };

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={styles.dateButton}
        onPress={() => setShowModal(true)}
      >
        <View style={styles.dateButtonContent}>
          <Feather name="calendar" size={20} color="#60A5FA" />
          <View style={styles.dateTextContainer}>
            <Text style={[
              styles.dateText, 
              !value && styles.placeholderText
            ]}>
              {formatDisplayDate(value)}
            </Text>
            {value && (
              <Text style={styles.timeToGoal}>
                {getTimeToGoal(value)} to go
              </Text>
            )}
          </View>
        </View>
        <Feather name="chevron-down" size={20} color="#8899A6" />
      </TouchableOpacity>

      {/* Preset Options Modal */}
      <Modal
        visible={showModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Target Date</Text>
              <TouchableOpacity 
                onPress={() => setShowModal(false)}
                style={styles.closeButton}
              >
                <Feather name="x" size={24} color="#8899A6" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.optionsContainer}>
              <Text style={styles.sectionTitle}>Quick Options</Text>
              
              {presetOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={styles.presetOption}
                  onPress={() => handlePresetSelect(option)}
                >
                  <View style={styles.presetIconContainer}>
                    <MaterialCommunityIcons 
                      name={option.icon} 
                      size={24} 
                      color="#60A5FA" 
                    />
                  </View>
                  <View style={styles.presetContent}>
                    <Text style={styles.presetLabel}>{option.label}</Text>
                    <Text style={styles.presetDescription}>{option.description}</Text>
                    <Text style={styles.presetDate}>
                      {formatDisplayDate(option.getValue())}
                    </Text>
                  </View>
                  <Feather name="arrow-right" size={20} color="#8899A6" />
                </TouchableOpacity>
              ))}

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.customOption}
                onPress={handleCustomDate}
              >
                <View style={styles.customIconContainer}>
                  <Feather name="calendar" size={24} color="#FFC107" />
                </View>
                <View style={styles.presetContent}>
                  <Text style={styles.presetLabel}>Pick Specific Date</Text>
                  <Text style={styles.presetDescription}>Choose any date from calendar</Text>
                </View>
                <Feather name="arrow-right" size={20} color="#8899A6" />
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Calendar Date Picker */}
      <DateTimePickerModal
        isVisible={showDatePicker}
        mode="date"
        onConfirm={handleDateConfirm}
        onCancel={handleDateCancel}
        minimumDate={new Date()}
        maximumDate={moment().add(10, 'years').toDate()}
        date={value ? new Date(value) : new Date()}
        display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
        headerTextIOS="Pick a Date"
        confirmTextIOS="Confirm"
        cancelTextIOS="Cancel"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  dateButton: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.3)",
  },
  dateButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  dateTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  dateText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "500",
  },
  placeholderText: {
    color: "#8899A6",
  },
  timeToGoal: {
    color: "#60A5FA",
    fontSize: 12,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#1E293B",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  modalTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  closeButton: {
    padding: 4,
  },
  optionsContainer: {
    padding: 20,
  },
  sectionTitle: {
    color: "#8899A6",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 16,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  presetOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.2)",
  },
  customOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 193, 7, 0.1)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 193, 7, 0.3)",
  },
  presetIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(96, 165, 250, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  customIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 193, 7, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  presetContent: {
    flex: 1,
  },
  presetLabel: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  presetDescription: {
    color: "#8899A6",
    fontSize: 14,
    marginBottom: 4,
  },
  presetDate: {
    color: "#60A5FA",
    fontSize: 12,
    fontWeight: "500",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginVertical: 16,
  },
});

export default GoalDatePicker;