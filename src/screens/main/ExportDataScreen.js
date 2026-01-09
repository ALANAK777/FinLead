import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Dimensions,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import moment from "moment";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { useTransactions } from "../../hooks/useTransactions";
import { useBudgets } from "../../hooks/useBudgets";
import { useProfile } from "../../contexts/ProfileContext";
import { useAuth } from "../../contexts/AuthContext";
import { PDFReportService } from "../../services/PDFReportService";
import { EmailService } from "../../services/EmailService";

const { width } = Dimensions.get("window");

const ExportDataScreen = ({ navigation }) => {
  const [selectedPeriod, setSelectedPeriod] = useState("30d");
  const [loading, setLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [autoEmailLoading, setAutoEmailLoading] = useState(false);
  const [startDate, setStartDate] = useState(
    moment().subtract(30, "days").toDate()
  );
  const [endDate, setEndDate] = useState(new Date());
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [pickerMode, setPickerMode] = useState("start"); // 'start' or 'end'
  const [emailAddress, setEmailAddress] = useState("");
  const [showEmailSection, setShowEmailSection] = useState(false);
  const [previewCount, setPreviewCount] = useState(0);

  const { transactions } = useTransactions();
  const { categoryBudgets } = useBudgets();
  const { profile } = useProfile();
  const { user } = useAuth();

  useEffect(() => {
    updatePreview();
  }, [selectedPeriod, startDate, endDate, transactions]);

  const updatePreview = () => {
    const filtered = getFilteredTransactions();
    setPreviewCount(filtered.length);
  };

  const showDatePicker = (mode) => {
    setPickerMode(mode);
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = (date) => {
    if (pickerMode === "start") {
      setStartDate(date);
    } else {
      setEndDate(date);
    }
    hideDatePicker();
    setSelectedPeriod("custom");
  };

  const getFilteredTransactions = () => {
    let filteredTransactions = transactions;
    if (selectedPeriod === "custom") {
      if (startDate && endDate) {
        filteredTransactions = transactions.filter((t) =>
          moment(t.transaction_date).isBetween(startDate, endDate, null, "[]")
        );
      }
    } else {
      let days = 30;
      if (selectedPeriod === "90d") days = 90;
      if (selectedPeriod === "all") days = 36500; // 100 years

      const periodStartDate = moment().subtract(days, "days");
      filteredTransactions = transactions.filter((t) =>
        moment(t.transaction_date).isAfter(periodStartDate)
      );
    }
    return filteredTransactions;
  };

  const handleSendEmail = async () => {
    if (!EmailService.validateEmail(emailAddress)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    const filteredTransactions = getFilteredTransactions();

    if (filteredTransactions.length === 0) {
      Alert.alert(
        "No Data",
        "There are no transactions to export for the selected period."
      );
      return;
    }

    setEmailLoading(true);

    try {
      const html = PDFReportService.generateHTML(
        profile,
        filteredTransactions,
        categoryBudgets
      );
      const { uri } = await Print.printToFileAsync({ html });

      const success = await EmailService.sendReportByEmail(
        emailAddress,
        uri,
        profile,
        filteredTransactions
      );

      if (success) {
        setEmailAddress("");
        setShowEmailSection(false);
        Alert.alert("Success", "Report sent successfully!");
      }
    } catch (error) {
      console.error("Error sending email:", error);
      Alert.alert("Error", "An error occurred while sending the email.");
    } finally {
      setEmailLoading(false);
    }
  };

  const handleSendAutomaticEmail = async () => {
    const filteredTransactions = getFilteredTransactions();

    if (filteredTransactions.length === 0) {
      Alert.alert(
        "No Data",
        "There are no transactions to export for the selected period."
      );
      return;
    }

    if (!user?.email) {
      Alert.alert(
        "Email Not Available",
        "Your account email is not available."
      );
      return;
    }

    setAutoEmailLoading(true);

    try {
      const html = PDFReportService.generateHTML(
        profile,
        filteredTransactions,
        categoryBudgets
      );
      const { uri } = await Print.printToFileAsync({ html });

      await EmailService.sendReportAutomatically(
        uri,
        profile,
        filteredTransactions,
        user
      );

      Alert.alert("Success", `Report sent to ${user.email}`);
    } catch (error) {
      console.error("Error sending automatic email:", error);
      Alert.alert(
        "Error",
        "An error occurred while sending the email automatically."
      );
    } finally {
      setAutoEmailLoading(false);
    }
  };

  const handleGeneratePDF = async () => {
    const filteredTransactions = getFilteredTransactions();

    if (filteredTransactions.length === 0) {
      Alert.alert(
        "No Data",
        "There are no transactions to export for the selected period."
      );
      return;
    }

    setLoading(true);

    try {
      const html = PDFReportService.generateHTML(
        profile,
        filteredTransactions,
        categoryBudgets
      );
      const { uri } = await Print.printToFileAsync({ html });

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(
          "Sharing Not Available",
          "Sharing is not available on this device."
        );
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: "Share your statement",
      });
    } catch (error) {
      console.error("Error generating PDF:", error);
      Alert.alert("Error", "An error occurred while generating the PDF.");
    } finally {
      setLoading(false);
    }
  };

  const PeriodOption = ({ id, label, icon }) => (
    <TouchableOpacity
      style={[
        styles.periodOption,
        selectedPeriod === id && styles.periodOptionActive,
      ]}
      onPress={() => {
        setSelectedPeriod(id);
        if (id !== "custom") {
          // Reset dates for visual consistency if needed,
          // though logic handles it based on ID
        }
      }}
    >
      <MaterialCommunityIcons
        name={icon}
        size={24}
        color={selectedPeriod === id ? "#fff" : "#94a3b8"}
      />
      <Text
        style={[
          styles.periodOptionText,
          selectedPeriod === id && styles.periodOptionTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <LinearGradient colors={["#0f172a", "#1e293b"]} style={styles.container}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Feather name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Export Data</Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Summary Card */}
            <BlurView intensity={20} tint="dark" style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <View style={styles.iconContainer}>
                  <MaterialCommunityIcons
                    name="file-document-outline"
                    size={32}
                    color="#38bdf8"
                  />
                </View>
                <View>
                  <Text style={styles.summaryTitle}>Statement Preview</Text>
                  <Text style={styles.summarySubtitle}>
                    {selectedPeriod === "all"
                      ? "All Time"
                      : selectedPeriod === "custom"
                      ? "Custom Range"
                      : `Last ${selectedPeriod === "30d" ? "30" : "90"} Days`}
                  </Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{previewCount}</Text>
                  <Text style={styles.statLabel}>Transactions</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>PDF</Text>
                  <Text style={styles.statLabel}>Format</Text>
                </View>
              </View>
            </BlurView>

            <Text style={styles.sectionTitle}>Select Period</Text>

            <View style={styles.periodContainer}>
              <PeriodOption id="30d" label="30 Days" icon="calendar-month" />
              <PeriodOption id="90d" label="90 Days" icon="calendar-clock" />
              <PeriodOption id="all" label="All Time" icon="calendar-check" />
              <PeriodOption id="custom" label="Custom" icon="calendar-edit" />
            </View>

            {selectedPeriod === "custom" && (
              <View style={styles.dateRangeContainer}>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => showDatePicker("start")}
                >
                  <Text style={styles.dateLabel}>From</Text>
                  <Text style={styles.dateValue}>
                    {startDate
                      ? moment(startDate).format("DD MMM YYYY")
                      : "Select"}
                  </Text>
                </TouchableOpacity>
                <View style={styles.dateDivider} />
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => showDatePicker("end")}
                >
                  <Text style={styles.dateLabel}>To</Text>
                  <Text style={styles.dateValue}>
                    {endDate ? moment(endDate).format("DD MMM YYYY") : "Select"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.sectionTitle}>Export Options</Text>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleGeneratePDF}
              disabled={loading}
            >
              <LinearGradient
                colors={["#3b82f6", "#2563eb"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.actionGradient}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <MaterialCommunityIcons
                      name="share-variant"
                      size={24}
                      color="#fff"
                    />
                    <View style={styles.actionTextContainer}>
                      <Text style={styles.actionTitle}>Share Statement</Text>
                      <Text style={styles.actionSubtitle}>
                        Generate PDF and share via...
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={24}
                      color="rgba(255,255,255,0.5)"
                    />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {user?.email && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={handleSendAutomaticEmail}
                disabled={autoEmailLoading}
              >
                <LinearGradient
                  colors={["#10b981", "#059669"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.actionGradient}
                >
                  {autoEmailLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <MaterialCommunityIcons
                        name="email-fast"
                        size={24}
                        color="#fff"
                      />
                      <View style={styles.actionTextContainer}>
                        <Text style={styles.actionTitle}>Quick Email</Text>
                        <Text style={styles.actionSubtitle}>
                          Send to {user.email}
                        </Text>
                      </View>
                      <Feather
                        name="chevron-right"
                        size={24}
                        color="rgba(255,255,255,0.5)"
                      />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            )}

            <View style={styles.manualEmailContainer}>
              <TouchableOpacity
                style={styles.manualEmailHeader}
                onPress={() => setShowEmailSection(!showEmailSection)}
              >
                <View style={styles.manualEmailTitleRow}>
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: "rgba(249, 115, 22, 0.2)" },
                    ]}
                  >
                    <Feather name="mail" size={20} color="#f97316" />
                  </View>
                  <Text style={styles.manualEmailTitle}>
                    Send to another email
                  </Text>
                </View>
                <Feather
                  name={showEmailSection ? "chevron-up" : "chevron-down"}
                  size={20}
                  color="#94a3b8"
                />
              </TouchableOpacity>

              {showEmailSection && (
                <View style={styles.manualEmailContent}>
                  <TextInput
                    style={styles.emailInput}
                    placeholder="recipient@example.com"
                    placeholderTextColor="#64748b"
                    value={emailAddress}
                    onChangeText={setEmailAddress}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    style={styles.sendButton}
                    onPress={handleSendEmail}
                    disabled={emailLoading}
                  >
                    {emailLoading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.sendButtonText}>Send Report</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <DateTimePickerModal
          isVisible={isDatePickerVisible}
          mode="date"
          onConfirm={handleConfirm}
          onCancel={hideDatePicker}
          maximumDate={new Date()}
        />
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 40 : 10,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  summaryCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 30,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "rgba(56, 189, 248, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
  summarySubtitle: {
    fontSize: 14,
    color: "#94a3b8",
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 16,
    padding: 15,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  statLabel: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#94a3b8",
    marginBottom: 15,
    marginLeft: 5,
  },
  periodContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  periodOption: {
    width: (width - 50) / 2,
    backgroundColor: "rgba(30, 41, 59, 0.5)",
    borderRadius: 16,
    padding: 15,
    marginBottom: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  periodOptionActive: {
    backgroundColor: "#3b82f6",
    borderColor: "#3b82f6",
  },
  periodOptionText: {
    color: "#94a3b8",
    marginTop: 8,
    fontWeight: "600",
  },
  periodOptionTextActive: {
    color: "#fff",
  },
  dateRangeContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 15,
    marginBottom: 30,
    alignItems: "center",
  },
  dateButton: {
    flex: 1,
    alignItems: "center",
  },
  dateLabel: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 4,
  },
  dateValue: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
  },
  dateDivider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginHorizontal: 10,
  },
  actionButton: {
    marginBottom: 15,
    borderRadius: 20,
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  actionGradient: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
  },
  actionTextContainer: {
    flex: 1,
    marginLeft: 15,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
  },
  actionSubtitle: {
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
  manualEmailContainer: {
    backgroundColor: "rgba(30, 41, 59, 0.5)",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  manualEmailHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
  },
  manualEmailTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  manualEmailTitle: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "500",
  },
  manualEmailContent: {
    padding: 20,
    paddingTop: 0,
  },
  emailInput: {
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 12,
    padding: 15,
    color: "#fff",
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  sendButton: {
    backgroundColor: "#f97316",
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
  },
  sendButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});

export default ExportDataScreen;
