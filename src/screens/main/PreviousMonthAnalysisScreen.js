import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  ScrollView,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { PieChart } from "react-native-gifted-charts";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import { useTransactions } from "../../hooks/useTransactions";
import { useBudgets } from "../../hooks/useBudgets";
import { useCategories } from "../../hooks/useCategories";
import moment from "moment";

const PreviousMonthAnalysisScreen = ({ navigation }) => {
  const { transactions } = useTransactions();
  const { setMonthlyBudgetAmount, addCategoryBudget } = useBudgets();
  const { categories } = useCategories();

  const [selectedMonth, setSelectedMonth] = useState(
    moment().subtract(1, "month").format("YYYY-MM")
  );
  const [isApplying, setIsApplying] = useState(false);

  // Animation refs
  const headerAnimated = useRef(new Animated.Value(0)).current;
  const cardsAnimated = useRef(new Animated.Value(0)).current;
  const chartAnimated = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start entrance animations
    Animated.stagger(300, [
      Animated.timing(headerAnimated, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.back(1.5)),
        useNativeDriver: true,
      }),
      Animated.timing(cardsAnimated, {
        toValue: 1,
        duration: 1000,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(chartAnimated, {
        toValue: 1,
        duration: 1200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const monthlyAnalysis = useMemo(() => {
    const selectedTransactions = transactions.filter(
      (t) => moment(t.transaction_date).format("YYYY-MM") === selectedMonth
    );

    // Helper function to check if transaction is salary
    const isSalaryTransaction = (transaction) => {
      const categoryName = transaction.categories?.name || "";
      return categoryName.toLowerCase().includes("salary");
    };

    const expenseTransactions = selectedTransactions.filter(
      (t) => t.type === "expense" && !isSalaryTransaction(t)
    );
    const incomeTransactions = selectedTransactions.filter(
      (t) => t.type === "income"
    );

    const totalExpense = expenseTransactions.reduce(
      (sum, t) => sum + Number(t.amount),
      0
    );
    const totalIncome = incomeTransactions.reduce(
      (sum, t) => sum + Number(t.amount),
      0
    );

    // Calculate category-wise spending (excluding salary)
    const categorySpending = {};
    const defaultColors = [
      "#60A5FA",
      "#F87171",
      "#4ADE80",
      "#FBBF24",
      "#A78BFA",
      "#F472B6",
    ];
    let colorIndex = 0;

    expenseTransactions.forEach((t) => {
      const categoryName = t.categories?.name || "Other";
      if (categorySpending[categoryName]) {
        categorySpending[categoryName].value += Number(t.amount);
        categorySpending[categoryName].transactions.push(t);
      } else {
        categorySpending[categoryName] = {
          value: Number(t.amount),
          label: categoryName,
          color:
            t.categories?.color ||
            defaultColors[colorIndex % defaultColors.length],
          transactions: [t],
          categoryId: t.category_id,
        };
        colorIndex++;
      }
    });

    const pieChartData = Object.values(categorySpending);

    return {
      month: moment(selectedMonth).format("MMMM YYYY"),
      totalExpense,
      totalIncome,
      balance: totalIncome - totalExpense,
      categorySpending,
      pieChartData,
      transactionCount: selectedTransactions.length,
      expenseCount: expenseTransactions.length,
      incomeCount: incomeTransactions.length,
    };
  }, [transactions, selectedMonth]);

  const handleApplyBudget = async () => {
    if (monthlyAnalysis.totalExpense === 0) {
      Alert.alert("No Data", "No expenses found for the selected month.");
      return;
    }

    Alert.alert(
      "Apply Previous Month Budget",
      `This will set your current month budget based on ${
        monthlyAnalysis.month
      } spending (₹${monthlyAnalysis.totalExpense.toLocaleString()}) with a 10% buffer.\n\nContinue?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Apply",
          onPress: async () => {
            setIsApplying(true);

            try {
              // Calculate total budget with 10% buffer
              const totalBudget = Math.ceil(monthlyAnalysis.totalExpense * 1.1);

              // Set the monthly budget
              await setMonthlyBudgetAmount(totalBudget);

              // Add category budgets based on previous spending
              for (const [categoryName, data] of Object.entries(
                monthlyAnalysis.categorySpending
              )) {
                if (data.categoryId && data.value > 0) {
                  const categoryBudget = Math.ceil(data.value * 1.1);
                  await addCategoryBudget({
                    category_id: data.categoryId,
                    amount: categoryBudget,
                    end_date: moment().endOf("month").format("YYYY-MM-DD"),
                  });
                }
              }

              Alert.alert(
                "Budget Applied Successfully",
                `Your budget for ${moment().format(
                  "MMMM YYYY"
                )} has been set based on ${monthlyAnalysis.month} spending.`,
                [
                  {
                    text: "Go to Budgets",
                    onPress: () =>
                      navigation.navigate("MainTabs", { screen: "Budgets" }),
                  },
                ]
              );
            } catch (error) {
              console.error("Error applying budget:", error);
              Alert.alert("Error", "Failed to apply budget. Please try again.");
            } finally {
              setIsApplying(false);
            }
          },
        },
      ]
    );
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const StatCard = ({ title, value, subtitle, color, icon }) => (
    <Animated.View
      style={[
        styles.statCard,
        {
          opacity: cardsAnimated,
          transform: [
            {
              translateY: cardsAnimated.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
              }),
            },
          ],
        },
      ]}
    >
      <BlurView intensity={20} style={styles.statCardBlur}>
        <LinearGradient
          colors={[`${color}20`, `${color}10`, "transparent"]}
          style={styles.statCardGradient}
        >
          <View style={styles.statCardHeader}>
            <MaterialCommunityIcons name={icon} size={28} color={color} />
            <View style={[styles.statCardGlow, { backgroundColor: color }]} />
          </View>
          <Text style={styles.statTitle}>{title}</Text>
          <Text style={[styles.statValue, { color }]}>
            {formatCurrency(value)}
          </Text>
          {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
        </LinearGradient>
      </BlurView>
    </Animated.View>
  );

  const CategoryCard = ({ category, data }) => (
    <View style={styles.categoryCard}>
      <View style={styles.categoryHeader}>
        <View style={[styles.categoryColor, { backgroundColor: data.color }]} />
        <Text style={styles.categoryName}>{category}</Text>
        <Text style={styles.categoryAmount}>{formatCurrency(data.value)}</Text>
      </View>
      <View style={styles.categoryDetails}>
        <Text style={styles.categoryTransactions}>
          {data.transactions.length} transactions
        </Text>
        <Text style={styles.categoryPercentage}>
          {((data.value / monthlyAnalysis.totalExpense) * 100).toFixed(1)}% of
          total
        </Text>
      </View>
    </View>
  );

  return (
    <ScreenWrapper>
      {/* Header */}
      <Animated.View
        style={[
          styles.header,
          {
            opacity: headerAnimated,
            transform: [
              {
                translateY: headerAnimated.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-30, 0],
                }),
              },
            ],
          },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Previous Month Analysis</Text>
          <Text style={styles.headerSubtitle}>
            {monthlyAnalysis.month} Spending Report
          </Text>
        </View>
      </Animated.View>

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <StatCard
            title="Total Expenses"
            value={monthlyAnalysis.totalExpense}
            subtitle={`${monthlyAnalysis.expenseCount} transactions`}
            color="#E74C3C"
            icon="trending-down"
          />
          <StatCard
            title="Total Income"
            value={monthlyAnalysis.totalIncome}
            subtitle={`${monthlyAnalysis.incomeCount} received`}
            color="#2ECC71"
            icon="trending-up"
          />
          <StatCard
            title="Net Balance"
            value={monthlyAnalysis.balance}
            subtitle={monthlyAnalysis.balance >= 0 ? "Surplus" : "Deficit"}
            color={monthlyAnalysis.balance >= 0 ? "#3498DB" : "#E67E22"}
            icon="wallet"
          />
        </View>

        {/* Pie Chart */}
        {monthlyAnalysis.pieChartData.length > 0 && (
          <Animated.View
            style={[
              styles.chartSection,
              {
                opacity: chartAnimated,
                transform: [
                  {
                    scale: chartAnimated.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.9, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <BlurView intensity={20} style={styles.chartContainer}>
              <Text style={styles.chartTitle}>Expense Breakdown</Text>
              <View style={styles.chartWrapper}>
                <PieChart
                  data={monthlyAnalysis.pieChartData}
                  donut
                  radius={80}
                  innerRadius={40}
                  centerLabelComponent={() => (
                    <View style={styles.chartCenter}>
                      <Text style={styles.chartCenterTitle}>Total</Text>
                      <Text style={styles.chartCenterValue}>
                        {formatCurrency(monthlyAnalysis.totalExpense)}
                      </Text>
                    </View>
                  )}
                />
              </View>
            </BlurView>
          </Animated.View>
        )}

        {/* Category Breakdown */}
        <View style={styles.categoriesSection}>
          <Text style={styles.sectionTitle}>Category Breakdown</Text>
          {Object.entries(monthlyAnalysis.categorySpending)
            .sort(([, a], [, b]) => b.value - a.value)
            .map(([category, data]) => (
              <CategoryCard key={category} category={category} data={data} />
            ))}
        </View>

        {/* Apply Budget Button */}
        <TouchableOpacity
          style={[styles.applyButton, { opacity: isApplying ? 0.7 : 1 }]}
          onPress={handleApplyBudget}
          disabled={isApplying || monthlyAnalysis.totalExpense === 0}
        >
          <LinearGradient
            colors={["#60A5FA", "#3B82F6"]}
            style={styles.applyButtonGradient}
          >
            <MaterialCommunityIcons
              name="calendar-check"
              size={24}
              color="#fff"
            />
            <Text style={styles.applyButtonText}>
              {isApplying ? "Applying..." : "Set This for Current Month"}
            </Text>
            {!isApplying && (
              <Feather name="arrow-right" size={20} color="#fff" />
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#8899A6",
    marginTop: 4,
  },
  summaryContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  statCard: {
    width: "32%",
    borderRadius: 16,
    overflow: "hidden",
  },
  statCardBlur: {
    borderRadius: 16,
  },
  statCardGradient: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  statCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  statCardGlow: {
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.6,
  },
  statTitle: {
    fontSize: 12,
    color: "#8899A6",
    fontWeight: "600",
    marginBottom: 6,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  statSubtitle: {
    fontSize: 11,
    color: "#8899A6",
  },
  chartSection: {
    marginHorizontal: 20,
    marginBottom: 30,
    borderRadius: 20,
    overflow: "hidden",
  },
  chartContainer: {
    padding: 25,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 20,
  },
  chartWrapper: {
    alignItems: "center",
  },
  chartCenter: {
    alignItems: "center",
  },
  chartCenterTitle: {
    fontSize: 12,
    color: "#8899A6",
    marginBottom: 4,
  },
  chartCenterValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#fff",
  },
  categoriesSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 20,
  },
  categoryCard: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  categoryColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  categoryName: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  categoryAmount: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#60A5FA",
  },
  categoryDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryTransactions: {
    fontSize: 14,
    color: "#8899A6",
  },
  categoryPercentage: {
    fontSize: 14,
    color: "#8899A6",
    fontWeight: "500",
  },
  applyButton: {
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 20,
  },
  applyButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 12,
  },
  applyButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default PreviousMonthAnalysisScreen;
