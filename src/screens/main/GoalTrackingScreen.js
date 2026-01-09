import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import moment from "moment";
import { useRoute, useNavigation } from "@react-navigation/native";
import { supabase } from "../../config/supabase";
import { useAuth } from "../../contexts/AuthContext";
import { useGoals } from "../../hooks/useGoals";
import ScreenWrapper from "../../components/layout/ScreenWrapper";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
  }).format(amount);
};

const GoalTrackingScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { goalId } = route.params;

  const [goal, setGoal] = useState(null);
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [contributionsLoading, setContributionsLoading] = useState(true);

  // Fetch goal details
  const fetchGoalDetails = async () => {
    if (!user || !goalId) return;

    try {
      const { data, error } = await supabase
        .from("financial_goals")
        .select("*")
        .eq("id", goalId)
        .eq("user_id", user.id)
        .single();

      if (error) throw error;
      setGoal(data);
    } catch (error) {
      console.error("Error fetching goal details:", error);
      Alert.alert("Error", "Failed to load goal details");
    } finally {
      setLoading(false);
    }
  };

  // Fetch contribution history
  const fetchContributions = async () => {
    if (!user || !goalId) return;

    try {
      const { data, error } = await supabase
        .from("goal_tracking")
        .select(
          `
          *,
          buffer_transfers(transfer_type, is_automated)
        `
        )
        .eq("goal_id", goalId)
        .eq("user_id", user.id)
        .order("contributed_at", { ascending: false });

      if (error) throw error;
      setContributions(data || []);
    } catch (error) {
      console.error("Error fetching contributions:", error);
    } finally {
      setContributionsLoading(false);
    }
  };

  useEffect(() => {
    fetchGoalDetails();
    fetchContributions();
  }, [user, goalId]);

  const progressPercentage = goal
    ? Math.min((goal.current_amount / goal.target_amount) * 100, 100)
    : 0;
  const remainingAmount = goal
    ? Math.max(goal.target_amount - goal.current_amount, 0)
    : 0;
  const daysRemaining =
    goal && goal.target_date
      ? Math.max(moment(goal.target_date).diff(moment(), "days"), 0)
      : null;

  const renderContributionItem = ({ item }) => {
    const isAutomated =
      item.contribution_source === "automated" ||
      item.contribution_source === "buffer_transfer";
    const isTransfer =
      item.contribution_source === "transfer_in" ||
      item.contribution_source === "transfer_out";
    const isTransferOut = item.contribution_source === "transfer_out";

    return (
      <View style={styles.contributionItem}>
        <View style={styles.contributionHeader}>
          <View style={styles.contributionInfo}>
            <Text
              style={[
                styles.contributionAmount,
                isTransferOut && styles.transferOutAmount,
              ]}
            >
              {isTransferOut ? "-" : "+"}
              {formatCurrency(Math.abs(item.contribution_amount))}
            </Text>
            <Text style={styles.contributionDate}>
              {moment(item.contributed_at).format("MMM DD, YYYY")}
            </Text>
          </View>
          <View style={styles.contributionBadge}>
            {isTransfer ? (
              <View
                style={[
                  styles.badge,
                  isTransferOut
                    ? styles.transferOutBadge
                    : styles.transferInBadge,
                ]}
              >
                <Feather
                  name={isTransferOut ? "arrow-up-right" : "arrow-down-left"}
                  size={12}
                  color="#fff"
                />
                <Text style={styles.badgeText}>Transfer</Text>
              </View>
            ) : isAutomated ? (
              <View style={[styles.badge, styles.automatedBadge]}>
                <MaterialIcons name="auto-awesome" size={12} color="#fff" />
                <Text style={styles.badgeText}>Auto</Text>
              </View>
            ) : (
              <View style={[styles.badge, styles.manualBadge]}>
                <Feather name="user" size={12} color="#fff" />
                <Text style={styles.badgeText}>Manual</Text>
              </View>
            )}
          </View>
        </View>
        {item.note && <Text style={styles.contributionNote}>{item.note}</Text>}
      </View>
    );
  };

  if (loading) {
    return (
      <ScreenWrapper>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      </ScreenWrapper>
    );
  }

  if (!goal) {
    return (
      <ScreenWrapper>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Goal not found</Text>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Feather name="chevron-left" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Goal Tracking</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Goal Overview Card */}
          <View style={styles.goalCard}>
            <View style={styles.goalHeader}>
              <Text style={styles.goalTitle}>{goal.title}</Text>
              {goal.is_achieved && (
                <View style={styles.achievedBadge}>
                  <MaterialIcons name="check-circle" size={16} color="#fff" />
                  <Text style={styles.achievedText}>Achieved!</Text>
                </View>
              )}
            </View>

            {/* Progress Section */}
            <View style={styles.progressSection}>
              <View style={styles.amountRow}>
                <Text style={styles.currentAmount}>
                  {formatCurrency(goal.current_amount)}
                </Text>
                <Text style={styles.targetAmount}>
                  of {formatCurrency(goal.target_amount)}
                </Text>
              </View>

              <View style={styles.progressBarContainer}>
                <View style={styles.progressBarBackground}>
                  <View
                    style={[
                      styles.progressBarForeground,
                      { width: `${progressPercentage}%` },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  {progressPercentage.toFixed(1)}%
                </Text>
              </View>
            </View>

            {/* Goal Stats */}
            <View style={styles.statsSection}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Remaining</Text>
                <Text style={styles.statValue}>
                  {formatCurrency(remainingAmount)}
                </Text>
              </View>
              {goal.target_date && (
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Days Left</Text>
                  <Text
                    style={[
                      styles.statValue,
                      { color: daysRemaining < 30 ? "#FF6B6B" : "#2ECC71" },
                    ]}
                  >
                    {daysRemaining > 0 ? daysRemaining : "Overdue"}
                  </Text>
                </View>
              )}
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Contributions</Text>
                <Text style={styles.statValue}>{contributions.length}</Text>
              </View>
            </View>

            {goal.target_date && (
              <View style={styles.dateInfo}>
                <Feather name="calendar" size={16} color="#8899A6" />
                <Text style={styles.dateText}>
                  Target: {moment(goal.target_date).format("MMM DD, YYYY")}
                </Text>
              </View>
            )}
          </View>

          {/* Contribution History */}
          <View style={styles.historySection}>
            <Text style={styles.historyTitle}>Contribution History</Text>

            {contributionsLoading ? (
              <ActivityIndicator
                size="small"
                color="#fff"
                style={{ marginTop: 20 }}
              />
            ) : contributions.length > 0 ? (
              <FlatList
                data={contributions}
                renderItem={renderContributionItem}
                keyExtractor={(item) => item.id.toString()}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={styles.emptyHistory}>
                <Feather name="inbox" size={48} color="#8899A6" />
                <Text style={styles.emptyHistoryText}>
                  No contributions yet
                </Text>
                <Text style={styles.emptyHistorySubText}>
                  Start adding funds to track your progress
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 10,
    marginTop: 10,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  goalCard: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  goalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  goalTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
    flex: 1,
  },
  achievedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2ECC71",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 5,
  },
  achievedText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  progressSection: {
    marginBottom: 20,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginBottom: 15,
    gap: 10,
  },
  currentAmount: {
    color: "#2ECC71",
    fontSize: 32,
    fontWeight: "bold",
  },
  targetAmount: {
    color: "#8899A6",
    fontSize: 16,
  },
  progressBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },
  progressBarBackground: {
    flex: 1,
    height: 12,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderRadius: 6,
    overflow: "hidden",
  },
  progressBarForeground: {
    height: "100%",
    backgroundColor: "#2ECC71",
    borderRadius: 6,
  },
  progressText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    minWidth: 45,
  },
  statsSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  statItem: {
    alignItems: "center",
  },
  statLabel: {
    color: "#8899A6",
    fontSize: 12,
    marginBottom: 5,
  },
  statValue: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  dateInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateText: {
    color: "#8899A6",
    fontSize: 14,
  },
  historySection: {
    marginBottom: 20,
  },
  historyTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  contributionItem: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
  },
  contributionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  contributionInfo: {
    flex: 1,
  },
  contributionAmount: {
    color: "#2ECC71",
    fontSize: 18,
    fontWeight: "bold",
  },
  transferOutAmount: {
    color: "#E74C3C",
  },
  contributionDate: {
    color: "#8899A6",
    fontSize: 14,
    marginTop: 2,
  },
  contributionBadge: {
    marginLeft: 10,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
  },
  automatedBadge: {
    backgroundColor: "#3498DB",
  },
  manualBadge: {
    backgroundColor: "#9B59B6",
  },
  transferInBadge: {
    backgroundColor: "#10b981",
  },
  transferOutBadge: {
    backgroundColor: "#f59e0b",
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  contributionNote: {
    color: "#8899A6",
    fontSize: 12,
    marginTop: 8,
    fontStyle: "italic",
  },
  emptyHistory: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyHistoryText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 15,
  },
  emptyHistorySubText: {
    color: "#8899A6",
    fontSize: 14,
    marginTop: 5,
    textAlign: "center",
  },
});

export default GoalTrackingScreen;
