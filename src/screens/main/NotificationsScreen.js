import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Dimensions,
  Platform,
  StatusBar,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useBudgets } from "../../hooks/useBudgets";
import { useTransactions } from "../../hooks/useTransactions";
import { NotificationService } from "../../services/NotificationService";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import { COLORS } from "../../constants/colors";

const { width: screenWidth } = Dimensions.get("window");

// Modern Header Component
const ModernHeader = ({ navigation, notificationCount, onClearAll }) => {
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Feather name="arrow-left" size={24} color={COLORS.text_primary} />
        </TouchableOpacity>
        {notificationCount > 0 && (
          <TouchableOpacity onPress={onClearAll} style={styles.clearButton}>
            <Text style={styles.clearButtonText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.titleContainer}>
        <Text style={styles.headerTitle}>Notifications</Text>
        {notificationCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{notificationCount}</Text>
          </View>
        )}
      </View>
    </View>
  );
};

// Modern Alert Card Component
const AlertCard = ({ alert, onDismiss }) => {
  const getAlertConfig = (level) => {
    switch (level) {
      case "danger":
        return {
          icon: "alert-octagon",
          color: COLORS.danger,
          bg: "rgba(231, 76, 60, 0.15)",
        };
      case "warning":
        return {
          icon: "alert-triangle",
          color: COLORS.warning,
          bg: "rgba(243, 156, 18, 0.15)",
        };
      default:
        return {
          icon: "info",
          color: COLORS.primary,
          bg: "rgba(0, 123, 255, 0.15)",
        };
    }
  };

  const config = getAlertConfig(alert.level);

  return (
    <View style={styles.cardContainer}>
      <View style={styles.cardContent}>
        <View style={[styles.iconContainer, { backgroundColor: config.bg }]}>
          <Feather name={config.icon} size={20} color={config.color} />
        </View>
        <View style={styles.textContainer}>
          <Text style={styles.cardTitle}>
            {alert.title ||
              (alert.level === "danger"
                ? "Budget Alert"
                : alert.level === "warning"
                ? "Warning"
                : "Info")}
          </Text>
          <Text style={styles.cardMessage}>{alert.message}</Text>
          <Text style={styles.cardTime}>Just now</Text>
        </View>
        <TouchableOpacity
          onPress={() => onDismiss(alert.id)}
          style={styles.closeButton}
        >
          <Feather name="x" size={18} color={COLORS.text_tertiary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const NotificationsScreen = ({ navigation }) => {
  const { categoryBudgets, budgetOverages } = useBudgets();
  const { transactions } = useTransactions();
  const [dismissedAlerts, setDismissedAlerts] = useState([]);

  const allAlerts = useMemo(() => {
    if (!categoryBudgets || !transactions) return [];

    const spendingAlerts = NotificationService.generateSpendingAlerts(
      categoryBudgets,
      transactions,
      budgetOverages
    );

    const overageAlerts = NotificationService.generateOverageAlerts(
      budgetOverages || [],
      categoryBudgets
    );

    const combinedAlerts = [...spendingAlerts, ...overageAlerts];

    return combinedAlerts.filter(
      (alert) => !dismissedAlerts.includes(alert.id)
    );
  }, [categoryBudgets, transactions, budgetOverages, dismissedAlerts]);

  const handleDismissAlert = (alertId) => {
    setDismissedAlerts((prev) => [...prev, alertId]);
  };

  const handleClearAll = () => {
    const allIds = allAlerts.map((a) => a.id);
    setDismissedAlerts((prev) => [...prev, ...allIds]);
  };

  return (
    <ScreenWrapper>
      <ModernHeader
        navigation={navigation}
        notificationCount={allAlerts.length}
        onClearAll={handleClearAll}
      />

      <FlatList
        data={allAlerts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <AlertCard alert={item} onDismiss={handleDismissAlert} />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBg}>
              <Feather
                name="bell-off"
                size={32}
                color={COLORS.text_secondary}
              />
            </View>
            <Text style={styles.emptyTitle}>No Notifications</Text>
            <Text style={styles.emptyText}>
              You're all caught up! Check back later for updates.
            </Text>
          </View>
        }
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surface_light,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.surface_medium,
  },
  clearButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: COLORS.surface_medium,
  },
  clearButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.text_secondary,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.text_primary,
    letterSpacing: -0.5,
  },
  badge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 12,
  },
  badgeText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "700",
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  cardContainer: {
    marginBottom: 16,
    backgroundColor: COLORS.surface_light,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.surface_medium,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
    marginRight: 8,
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text_primary,
    marginBottom: 4,
  },
  cardMessage: {
    fontSize: 14,
    color: COLORS.text_secondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  cardTime: {
    fontSize: 12,
    color: COLORS.text_tertiary,
  },
  closeButton: {
    padding: 8,
    marginTop: -4,
    marginRight: -8,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 100,
  },
  emptyIconBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.surface_light,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.surface_medium,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.text_primary,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.text_secondary,
    textAlign: "center",
    maxWidth: "70%",
    lineHeight: 24,
  },
});

export default NotificationsScreen;
