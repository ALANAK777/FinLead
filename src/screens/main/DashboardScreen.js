import React, { useMemo, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Dimensions,
  Animated,
  Easing,
  ScrollView,
  Platform,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useProfile } from "../../contexts/ProfileContext";
import { useTransactions } from "../../hooks/useTransactions";
import { useBudgets } from "../../hooks/useBudgets";
import { NotificationService } from "../../services/NotificationService";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import moment from "moment";
import { PieChart, BarChart } from "react-native-gifted-charts";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
// import AddTransactionFAB from "../../components/common/AddTransactionFAB";
import AddTransactionFAB from "./AddTransactionFAB";

const screenWidth = Dimensions.get("window").width;
const screenHeight = Dimensions.get("window").height;

// Particle Animation Component
const ParticleAnimation = () => {
  const particles = useRef(
    Array.from({ length: 15 }, (_, i) => ({
      id: i,
      animated: new Animated.Value(0),
      x: Math.random() * screenWidth,
      y: Math.random() * screenHeight,
      size: Math.random() * 4 + 2,
      color: ["#60A5FA", "#F87171", "#4ADE80", "#FBBF24", "#A78BFA"][
        Math.floor(Math.random() * 5)
      ],
    }))
  ).current;

  useEffect(() => {
    const animateParticles = () => {
      particles.forEach((particle) => {
        Animated.loop(
          Animated.timing(particle.animated, {
            toValue: 1,
            duration: 8000 + Math.random() * 4000,
            easing: Easing.linear,
            useNativeDriver: true,
          })
        ).start();
      });
    };
    animateParticles();
  }, []);

  return (
    <View style={styles.particleContainer}>
      {particles.map((particle) => (
        <Animated.View
          key={particle.id}
          style={[
            styles.particle,
            {
              left: particle.x,
              top: particle.y,
              width: particle.size,
              height: particle.size,
              backgroundColor: particle.color,
              transform: [
                {
                  translateY: particle.animated.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -screenHeight - 100],
                  }),
                },
                {
                  scale: particle.animated.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, 1, 0],
                  }),
                },
              ],
              opacity: particle.animated.interpolate({
                inputRange: [0, 0.1, 0.9, 1],
                outputRange: [0, 0.8, 0.8, 0],
              }),
            },
          ]}
        />
      ))}
    </View>
  );
};

// Animated Number Counter - Smooth transition without reset
const AnimatedCounter = ({ value, color = "#fff", fontSize = 16 }) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const [displayValue, setDisplayValue] = useState(0);
  const previousValue = useRef(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    // Ensure value is a valid number
    const targetValue =
      isNaN(value) || value === null || value === undefined ? 0 : Number(value);

    const listener = animatedValue.addListener(({ value: animValue }) => {
      setDisplayValue(Math.round(animValue));
    });

    // On first render, animate from 0. After that, animate from previous value
    if (isFirstRender.current) {
      isFirstRender.current = false;
      animatedValue.setValue(0);
    } else {
      // Don't reset - continue from current position for smooth transition
      animatedValue.setValue(previousValue.current);
    }

    // Animate to target value
    Animated.timing(animatedValue, {
      toValue: targetValue,
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      // Store the final value for next animation
      previousValue.current = targetValue;
    });

    return () => animatedValue.removeListener(listener);
  }, [value]);

  return (
    <Text style={[{ color, fontSize, fontWeight: "bold" }]}>
      {formatCurrency(displayValue)}
    </Text>
  );
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

// --- NEW: Function to format Y-Axis labels on the Bar Chart ---
const formatYAxisLabel = (value) => {
  if (value >= 10000000) {
    return `${(value / 10000000).toFixed(1)}Cr`;
  }
  if (value >= 100000) {
    return `${(value / 100000).toFixed(1)}L`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(0)}k`;
  }
  return value;
};

const PieChartLegend = ({ data, onLegendPress, selectedIndex }) => {
  return (
    <View style={styles.legendContainer}>
      {data.map((item, index) => (
        <TouchableOpacity
          key={`${item.label}-${index}`}
          style={[
            styles.legendItem,
            selectedIndex === index && styles.legendItemSelected,
          ]}
          onPress={() => onLegendPress(item, index)}
          activeOpacity={0.7}
        >
          <Animated.View
            style={[
              styles.legendColor,
              { backgroundColor: item.color },
              selectedIndex === index && styles.legendColorSelected,
            ]}
          />
          <View style={styles.legendTextContainer}>
            <Text
              style={[
                styles.legendText,
                selectedIndex === index && styles.legendTextSelected,
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
              adjustsFontSizeToFit={true}
              minimumFontScale={0.7}
            >
              {item.label}:
            </Text>
            <Text
              style={[
                styles.legendAmount,
                selectedIndex === index && styles.legendTextSelected,
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
              adjustsFontSizeToFit={true}
              minimumFontScale={0.7}
            >
              {formatCurrency(item.value)}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const DashboardScreen = ({ navigation }) => {
  const { profile } = useProfile();
  const { summary, transactions, loading, isRefreshing, refresh } = useTransactions();
  const { categoryBudgets, refresh: refreshBudgets } = useBudgets();

  // Animation refs
  const headerAnimated = useRef(new Animated.Value(0)).current;
  const cardsAnimated = useRef(new Animated.Value(0)).current;
  const chartAnimated = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const [currentTime, setCurrentTime] = useState(new Date());

  // Interactive chart states
  const [selectedPieData, setSelectedPieData] = useState(null);
  const [selectedExpensePieData, setSelectedExpensePieData] = useState(null);
  const [selectedIncomePieData, setSelectedIncomePieData] = useState(null);
  const [selectedBarData, setSelectedBarData] = useState(null);
  const [pieChartFocusedIndex, setPieChartFocusedIndex] = useState(-1);
  const [expensePieChartFocusedIndex, setExpensePieChartFocusedIndex] =
    useState(-1);
  const [incomePieChartFocusedIndex, setIncomePieChartFocusedIndex] =
    useState(-1);
  const [barChartFocusedIndex, setBarChartFocusedIndex] = useState(-1);
  const [selectedMonth, setSelectedMonth] = useState(
    moment().format("YYYY-MM")
  );
  const [showMonthSelector, setShowMonthSelector] = useState(false);

  // Initialize animations
  useEffect(() => {
    // Staggered entrance animations
    Animated.stagger(300, [
      Animated.timing(headerAnimated, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.back(1.7)),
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

    // Continuous pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Rotation animation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 10000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Update time every minute
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timeInterval);
  }, []);

  // Auto-refresh when screen comes into focus
  // Use a ref to track if we're already refreshing to prevent multiple calls
  const isFocusRefreshing = useRef(false);

  useFocusEffect(
    React.useCallback(() => {
      if (isFocusRefreshing.current) return;

      isFocusRefreshing.current = true;

      // Refresh transactions and related data when screen is focused (silently)
      const refreshData = async () => {
        try {
          await Promise.all([refresh(), refreshBudgets()]);
        } catch (error) {
          console.error("Error refreshing dashboard data:", error);
        } finally {
          isFocusRefreshing.current = false;
        }
      };

      refreshData();
    }, [])
  );

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const hasNotifications = useMemo(() => {
    if (!categoryBudgets || !transactions) return false;
    const alerts = NotificationService.generateSpendingAlerts(
      categoryBudgets,
      transactions
    );
    return alerts.length > 0;
  }, [categoryBudgets, transactions]);

  const { barChartData, pieChartData, incomePieChartData } = useMemo(() => {
    const monthlyData = {};
    for (let i = 5; i >= 0; i--) {
      const month = moment().subtract(i, "months");
      monthlyData[month.format("MMM")] = {
        monthLabel: month.format("MMM"),
        expenses: 0,
        income: 0,
        expenseTransactions: [],
        incomeTransactions: [],
      };
    }

    const categoryExpenses = {};
    const categoryIncomes = {};
    const defaultColors = [
      "#60A5FA",
      "#F87171",
      "#4ADE80",
      "#FBBF24",
      "#A78BFA",
      "#F472B6",
      "#10B981",
      "#F59E0B",
      "#EF4444",
      "#8B5CF6",
    ];
    let expenseColorIndex = 0;
    let incomeColorIndex = 0;

    // Helper function to check if transaction is salary
    const isSalaryTransaction = (transaction) => {
      const categoryName = transaction.categories?.name || "";
      return categoryName.toLowerCase().includes("salary");
    };

    transactions.forEach((t) => {
      // For expense pie chart - use selected month
      if (
        t.type === "expense" &&
        !isSalaryTransaction(t) &&
        moment(t.transaction_date).format("YYYY-MM") === selectedMonth
      ) {
        const categoryName = t.categories?.name || "Other";
        if (categoryExpenses[categoryName]) {
          categoryExpenses[categoryName].value += Number(t.amount);
          categoryExpenses[categoryName].transactions.push(t);
        } else {
          categoryExpenses[categoryName] = {
            value: Number(t.amount),
            label: categoryName,
            color:
              t.categories?.color ||
              defaultColors[expenseColorIndex % defaultColors.length],
            transactions: [t],
          };
          expenseColorIndex++;
        }
      }

      // For income pie chart - use selected month
      if (
        t.type === "income" &&
        moment(t.transaction_date).format("YYYY-MM") === selectedMonth
      ) {
        const categoryName = t.categories?.name || "Other";
        if (categoryIncomes[categoryName]) {
          categoryIncomes[categoryName].value += Number(t.amount);
          categoryIncomes[categoryName].transactions.push(t);
        } else {
          categoryIncomes[categoryName] = {
            value: Number(t.amount),
            label: categoryName,
            color:
              t.categories?.color ||
              defaultColors[incomeColorIndex % defaultColors.length],
            transactions: [t],
          };
          incomeColorIndex++;
        }
      }

      // For bar chart - include both income and expenses
      const month = moment(t.transaction_date).format("MMM");
      if (monthlyData[month]) {
        if (t.type === "expense" && !isSalaryTransaction(t)) {
          monthlyData[month].expenses += Number(t.amount);
          monthlyData[month].expenseTransactions.push(t);
        } else if (t.type === "income") {
          monthlyData[month].income += Number(t.amount);
          monthlyData[month].incomeTransactions.push(t);
        }
      }
    });

    // Create bar chart data with both income and expense bars
    const finalBarData = [];
    Object.values(monthlyData).forEach((monthData, index) => {
      // Income bar
      finalBarData.push({
        value: monthData.income,
        label: monthData.monthLabel,
        frontColor: barChartFocusedIndex === index * 2 ? "#4ADE80" : "#2ECC71",
        gradientColor:
          barChartFocusedIndex === index * 2 ? "#6EE7A5" : "#4ADE80",
        spacing: 5,
        labelWidth: 40,
        labelTextStyle: {
          color: barChartFocusedIndex === index * 2 ? "#fff" : "#ccc",
          fontSize: 10,
        },
        transactions: monthData.incomeTransactions,
        monthData: monthData,
        type: "income",
        barWidth: 25,
      });

      // Expense bar
      finalBarData.push({
        value: monthData.expenses,
        label: "", // Empty label for expense bar to avoid duplication
        frontColor:
          barChartFocusedIndex === index * 2 + 1 ? "#FF6B6B" : "#E74C3C",
        gradientColor:
          barChartFocusedIndex === index * 2 + 1 ? "#FF8E53" : "#F87171",
        spacing: index === Object.values(monthlyData).length - 1 ? 25 : 15, // Last item spacing
        labelWidth: 40,
        labelTextStyle: {
          color: barChartFocusedIndex === index * 2 + 1 ? "#fff" : "#ccc",
          fontSize: 10,
        },
        transactions: monthData.expenseTransactions,
        monthData: monthData,
        type: "expense",
        barWidth: 25,
      });
    });

    const finalPieData = Object.values(categoryExpenses).map((cat, index) => ({
      ...cat,
      focused: expensePieChartFocusedIndex === index,
      strokeWidth: expensePieChartFocusedIndex === index ? 3 : 0,
      strokeColor: "#fff",
    }));

    const finalIncomePieData = Object.values(categoryIncomes).map(
      (cat, index) => ({
        ...cat,
        focused: incomePieChartFocusedIndex === index,
        strokeWidth: incomePieChartFocusedIndex === index ? 3 : 0,
        strokeColor: "#fff",
      })
    );

    return {
      barChartData: finalBarData,
      pieChartData: finalPieData,
      incomePieChartData: finalIncomePieData,
    };
  }, [
    transactions,
    expensePieChartFocusedIndex,
    incomePieChartFocusedIndex,
    barChartFocusedIndex,
    selectedMonth,
  ]);

  // Calculate selected month's total expenses and income
  const selectedMonthTotal = useMemo(() => {
    return transactions
      .filter((t) => {
        const categoryName = t.categories?.name || "";
        const isSalary = categoryName.toLowerCase().includes("salary");
        return (
          t.type === "expense" &&
          !isSalary &&
          moment(t.transaction_date).format("YYYY-MM") === selectedMonth
        );
      })
      .reduce((total, t) => total + Number(t.amount), 0);
  }, [transactions, selectedMonth]);

  const selectedMonthIncomeTotal = useMemo(() => {
    return transactions
      .filter((t) => {
        return (
          t.type === "income" &&
          moment(t.transaction_date).format("YYYY-MM") === selectedMonth
        );
      })
      .reduce((total, t) => total + Number(t.amount), 0);
  }, [transactions, selectedMonth]);
  const handlePieChartPress = (item, index) => {
    setExpensePieChartFocusedIndex(
      expensePieChartFocusedIndex === index ? -1 : index
    );
    setSelectedExpensePieData(
      expensePieChartFocusedIndex === index ? null : item
    );
  };

  const handleIncomePieChartPress = (item, index) => {
    setIncomePieChartFocusedIndex(
      incomePieChartFocusedIndex === index ? -1 : index
    );
    setSelectedIncomePieData(
      incomePieChartFocusedIndex === index ? null : item
    );
  };

  const handleBarChartPress = (item, index) => {
    setBarChartFocusedIndex(barChartFocusedIndex === index ? -1 : index);
    setSelectedBarData(
      barChartFocusedIndex === index
        ? null
        : {
            ...item,
            label:
              item.type === "income"
                ? `${item.monthData.monthLabel} Income`
                : `${item.monthData.monthLabel} Expenses`,
            type: item.type,
          }
    );
  };

  // Reset chart selections when data changes
  useEffect(() => {
    setPieChartFocusedIndex(-1);
    setExpensePieChartFocusedIndex(-1);
    setIncomePieChartFocusedIndex(-1);
    setBarChartFocusedIndex(-1);
    setSelectedPieData(null);
    setSelectedExpensePieData(null);
    setSelectedIncomePieData(null);
    setSelectedBarData(null);
  }, [transactions, selectedMonth]);

  // Generate available months from transactions
  const availableMonths = useMemo(() => {
    const months = new Set();
    transactions.forEach((t) => {
      if (t.type === "expense") {
        months.add(moment(t.transaction_date).format("YYYY-MM"));
      }
    });

    // Add current month if not present
    months.add(moment().format("YYYY-MM"));

    // Convert to array and sort
    return Array.from(months)
      .sort((a, b) => moment(b).diff(moment(a)))
      .slice(0, 12); // Show last 12 months
  }, [transactions]);

  // Month Selector Component
  const MonthSelector = () => {
    const selectorAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (showMonthSelector) {
        Animated.timing(selectorAnim, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      } else {
        Animated.timing(selectorAnim, {
          toValue: 0,
          duration: 200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }).start();
      }
    }, [showMonthSelector]);

    if (!showMonthSelector) return null;

    return (
      <Animated.View
        style={[
          styles.monthSelectorOverlay,
          {
            opacity: selectorAnim,
            transform: [
              {
                scale: selectorAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.8, 1],
                }),
              },
            ],
          },
        ]}
      >
        <TouchableOpacity
          style={styles.monthSelectorBackground}
          onPress={() => setShowMonthSelector(false)}
        />
        <View style={styles.monthSelectorContainer}>
          <View style={styles.monthSelectorHeader}>
            <Text style={styles.monthSelectorTitle}>Select Month</Text>
            <TouchableOpacity
              onPress={() => setShowMonthSelector(false)}
              style={styles.monthSelectorClose}
            >
              <Feather name="x" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <ScrollView
            style={styles.monthSelectorList}
            showsVerticalScrollIndicator={false}
          >
            {availableMonths.map((month) => (
              <TouchableOpacity
                key={month}
                style={[
                  styles.monthSelectorItem,
                  selectedMonth === month && styles.monthSelectorItemSelected,
                ]}
                onPress={() => {
                  setSelectedMonth(month);
                  setShowMonthSelector(false);
                }}
              >
                <Text
                  style={[
                    styles.monthSelectorItemText,
                    selectedMonth === month &&
                      styles.monthSelectorItemTextSelected,
                  ]}
                >
                  {moment(month).format("MMMM YYYY")}
                </Text>
                {selectedMonth === month && (
                  <Feather name="check" size={20} color="#60A5FA" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Animated.View>
    );
  };

  // Interactive Chart Details Component
  const ChartDetailsModal = ({
    data,
    type,
    chartType = "expense",
    onClose,
  }) => {
    const detailsAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      Animated.timing(detailsAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }, []);

    if (!data) return null;

    // For bar chart, determine income/expense from data.type
    const isIncome =
      type === "bar" ? data.type === "income" : chartType === "income";
    const iconName = isIncome ? "trending-up" : "trending-down";
    const iconColor = isIncome ? "#2ECC71" : "#E74C3C";

    // For bar chart, use different logic for total amounts
    let totalAmount, totalLabel;
    if (type === "bar") {
      totalAmount = data.value; // Already the amount for this specific bar
      totalLabel = data.type === "income" ? "income" : "expenses";
    } else {
      totalAmount = isIncome ? selectedMonthIncomeTotal : selectedMonthTotal;
      totalLabel = isIncome ? "total income" : "total expenses";
    }

    return (
      <Animated.View
        style={[
          styles.chartDetailsOverlay,
          {
            opacity: detailsAnim,
            transform: [
              {
                scale: detailsAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.8, 1],
                }),
              },
            ],
          },
        ]}
      >
        <TouchableOpacity style={styles.overlayBackground} onPress={onClose} />
        <View style={styles.chartDetailsContainer}>
          <LinearGradient
            colors={["rgba(20,25,35,0.95)", "rgba(15,20,30,0.98)"]}
            style={styles.chartDetailsContent}
          >
            <View style={styles.chartDetailsHeader}>
              <Text style={styles.chartDetailsTitle}>
                {type === "pie"
                  ? data.label
                  : data.label ||
                    `${data.monthData?.monthLabel} ${
                      isIncome ? "Income" : "Expenses"
                    }`}
              </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Feather name="x" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.chartDetailsAmount,
                isIncome && { backgroundColor: "rgba(74, 222, 128, 0.1)" },
              ]}
            >
              <Text
                style={[
                  styles.chartDetailsAmountText,
                  isIncome && { color: "#4ADE80" },
                ]}
              >
                {formatCurrency(data.value)}
              </Text>
              {type === "pie" && (
                <Text style={styles.chartDetailsPercentage}>
                  {((data.value / totalAmount) * 100).toFixed(1)}% of{" "}
                  {totalLabel}
                </Text>
              )}
            </View>

            <Text style={styles.chartDetailsSubtitle}>Recent Transactions</Text>
            <ScrollView
              style={styles.chartDetailsTransactions}
              showsVerticalScrollIndicator={false}
            >
              {(data.transactions || [])
                .slice(0, 5)
                .map((transaction, index) => (
                  <View
                    key={transaction.id}
                    style={styles.chartDetailsTransaction}
                  >
                    <View
                      style={[
                        styles.chartDetailsTransactionIcon,
                        {
                          backgroundColor: isIncome
                            ? "rgba(46, 204, 113, 0.1)"
                            : "rgba(231, 76, 60, 0.1)",
                        },
                      ]}
                    >
                      <Feather name={iconName} size={16} color={iconColor} />
                    </View>
                    <View style={styles.chartDetailsTransactionInfo}>
                      <Text style={styles.chartDetailsTransactionDesc}>
                        {transaction.description || "Transaction"}
                      </Text>
                      <Text style={styles.chartDetailsTransactionDate}>
                        {moment(transaction.transaction_date).format("MMM DD")}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.chartDetailsTransactionAmount,
                        { color: iconColor },
                      ]}
                    >
                      {formatCurrency(transaction.amount)}
                    </Text>
                  </View>
                ))}
              {(data.transactions || []).length === 0 && (
                <Text style={styles.noTransactionsText}>
                  No transactions found
                </Text>
              )}
            </ScrollView>
          </LinearGradient>
        </View>
      </Animated.View>
    );
  };

  const StatCard = ({ title, value, color, icon, index }) => {
    return (
      <View style={styles.statCard}>
        <TouchableOpacity style={styles.statCardInner}>
          <LinearGradient
            colors={[`${color}20`, `${color}10`, "transparent"]}
            style={styles.statCardGradient}
          >
            <View style={styles.statCardHeader}>
              <MaterialCommunityIcons name={icon} size={24} color={color} />
              <Animated.View
                style={{
                  transform: [
                    {
                      rotate: rotateAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ["0deg", "360deg"],
                      }),
                    },
                  ],
                }}
              >
                <View
                  style={[styles.statCardGlow, { backgroundColor: color }]}
                />
              </Animated.View>
            </View>
            <Text style={styles.statTitle}>{title}</Text>
            <AnimatedCounter value={value} color={color} fontSize={18} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  };

  const TransactionItem = ({ item, index }) => {
    return (
      <View style={styles.transactionItem}>
        <TouchableOpacity style={styles.transactionItemInner}>
          <BlurView intensity={20} style={styles.transactionBlur}>
            <LinearGradient
              colors={["rgba(255,255,255,0.1)", "rgba(255,255,255,0.05)"]}
              style={styles.transactionGradient}
            >
              <View style={styles.transactionIcon}>
                <Feather
                  name={
                    item.type === "income" ? "trending-up" : "trending-down"
                  }
                  size={20}
                  color={item.type === "income" ? "#2ECC71" : "#E74C3C"}
                />
              </View>
              <View style={styles.transactionDetails}>
                <Text style={styles.transactionDesc}>
                  {item.description || "Transaction"}
                </Text>
                <Text style={styles.transactionDate}>
                  {moment(item.transaction_date).format("MMM DD, YYYY")}
                </Text>
              </View>
              <View style={styles.transactionAmountContainer}>
                <Text
                  style={[
                    styles.transactionAmount,
                    { color: item.type === "income" ? "#2ECC71" : "#E74C3C" },
                  ]}
                >
                  {formatCurrency(item.amount)}
                </Text>
                <View
                  style={[
                    styles.transactionIndicator,
                    {
                      backgroundColor:
                        item.type === "income" ? "#2ECC71" : "#E74C3C",
                    },
                  ]}
                />
              </View>
            </LinearGradient>
          </BlurView>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <ScreenWrapper>
      <ParticleAnimation />

      {/* Animated Header */}
      <Animated.View
        style={[
          styles.header,
          {
            transform: [
              {
                translateY: headerAnimated.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-50, 0],
                }),
              },
            ],
            opacity: headerAnimated,
          },
        ]}
      >
        <View style={styles.headerContent}>
          <View style={styles.greetingContainer}>
            <Text style={styles.greetingText}>{getGreeting()}</Text>
            <Text style={styles.userName}>{profile?.full_name || "User"}</Text>
            <Text style={styles.timeText}>
              {currentTime.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
          </View>
          <View style={styles.headerIcons}>
            <TouchableOpacity
              style={[styles.iconButton, styles.notificationButton]}
              onPress={() => navigation.navigate("Notifications")}
            >
              <Animated.View
                style={{
                  transform: [{ scale: pulseAnim }],
                }}
              >
                <LinearGradient
                  colors={["#007BFF", "#60A5FA"]}
                  style={styles.iconGradient}
                >
                  <Feather name="bell" size={20} color="#fff" />
                  {hasNotifications && (
                    <Animated.View
                      style={[
                        styles.notificationBadge,
                        {
                          transform: [{ scale: pulseAnim }],
                        },
                      ]}
                    />
                  )}
                </LinearGradient>
              </Animated.View>
            </TouchableOpacity>

            {/* Chat button - Show for all users, but handle differently */}
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => {
                if (profile?.app_mode === "pro") {
                  navigation.navigate("Chat");
                } else {
                  // Show upgrade prompt for non-pro users
                  Alert.alert(
                    "🤖 FinChat - Premium Feature",
                    "Switch to Pro Mode to unlock our AI Financial Assistant!\n\n✨ Smart expense analysis\n🎙️ Voice commands\n📊 Spending insights\n🌍 Multi-language support",
                    [
                      {
                        text: "Maybe Later",
                        style: "cancel",
                      },
                      {
                        text: "Switch to Pro",
                        style: "default",
                        onPress: () => navigation.navigate("Settings"),
                      },
                    ]
                  );
                }
              }}
            >
              <LinearGradient
                colors={
                  profile?.app_mode === "pro"
                    ? ["#007BFF", "#60A5FA"]
                    : ["#8899A6", "#6B7280"]
                }
                style={styles.iconGradient}
              >
                <Feather
                  name="message-circle"
                  size={20}
                  color={profile?.app_mode === "pro" ? "#fff" : "#D1D5DB"}
                />
                {profile?.app_mode !== "pro" && (
                  <View style={styles.premiumBadge}>
                    <MaterialCommunityIcons
                      name="crown"
                      size={12}
                      color="#FFD700"
                    />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.navigate("Settings")}
            >
              <Animated.View
                style={{
                  transform: [
                    {
                      rotate: rotateAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ["0deg", "360deg"],
                      }),
                    },
                  ],
                }}
              >
                <LinearGradient
                  colors={["#007BFF", "#60A5FA"]}
                  style={styles.iconGradient}
                >
                  <Feather name="settings" size={20} color="#fff" />
                </LinearGradient>
              </Animated.View>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      {loading && transactions.length === 0 ? (
        <View style={styles.loadingContainer}>
          <Animated.View
            style={{
              transform: [{ scale: pulseAnim }],
            }}
          >
            <ActivityIndicator size="large" color="#60A5FA" />
          </Animated.View>
          <Text style={styles.loadingText}>Loading your dashboard...</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => refresh(true)}
              tintColor="#60A5FA"
              colors={["#60A5FA"]}
            />
          }
        >
          {/* Animated Summary Cards */}
          <Animated.View
            style={[
              styles.summaryContainer,
              {
                transform: [
                  {
                    translateY: cardsAnimated.interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0],
                    }),
                  },
                ],
                opacity: cardsAnimated,
              },
            ]}
          >
            <Text style={styles.sectionTitle}>Financial Overview</Text>
            <View style={styles.statsRow}>
              <StatCard
                title="Income"
                value={summary.income}
                color="#2ECC71"
                icon="trending-up"
                index={0}
              />
              <StatCard
                title="Expenses"
                value={summary.expense}
                color="#E74C3C"
                icon="trending-down"
                index={1}
              />
            </View>
          </Animated.View>

          {/* Animated Pie Chart */}
          {/* Animated Pie Chart - Expenses */}
          <Animated.View
            style={[
              {
                transform: [
                  {
                    translateY: chartAnimated.interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0],
                    }),
                  },
                ],
                opacity: chartAnimated,
              },
            ]}
          >
            {/* <Text style={styles.sectionTitle}>Financial Overview</Text> */}
            <View style={styles.pieChartHeader}>
              <View style={styles.pieChartTitleContainer}>
                <Text style={[styles.sectionTitle, { color: "#E74C3C" }]}>
                  Monthly Expenses
                </Text>
                <TouchableOpacity
                  style={[
                    styles.monthSelectorButton,
                    {
                      borderColor: "#E74C3C",
                      backgroundColor: "rgba(237, 67, 15, 0.2)",
                    },
                  ]}
                  onPress={() => setShowMonthSelector(true)}
                >
                  <Text style={styles.monthSelectorButtonText}>
                    {moment(selectedMonth).format("MMM YYYY")}
                  </Text>
                  <Feather name="calendar" size={18} color="#E74C3C" />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.pieChartWrapper}>
              <BlurView intensity={30} style={styles.chartBlur}>
                {pieChartData.length > 0 ? (
                  <>
                    <PieChart
                      data={pieChartData}
                      donut
                      radius={90}
                      innerRadius={45}
                      focusOnPress
                      onPress={(item, index) =>
                        handlePieChartPress(item, index)
                      }
                      centerLabelComponent={() => (
                        <View style={styles.chartCenter}>
                          <Text
                            style={[
                              styles.chartCenterTitle,
                              { color: "#E74C3C" },
                            ]}
                          >
                            {selectedExpensePieData
                              ? selectedExpensePieData.label
                              : "Total"}
                          </Text>
                          <AnimatedCounter
                            value={
                              selectedExpensePieData
                                ? selectedExpensePieData.value
                                : selectedMonthTotal
                            }
                            color="#E74C3C"
                            fontSize={16}
                          />
                          {selectedExpensePieData ? (
                            <Text style={styles.chartCenterPercentage}>
                              {(
                                (selectedExpensePieData.value /
                                  (selectedMonthTotal || 1)) *
                                100
                              ).toFixed(1)}
                              %
                            </Text>
                          ) : (
                            <Text
                              style={[
                                styles.chartCenterPercentage,
                                { color: "#E74C3C" },
                              ]}
                            >
                              {moment(selectedMonth).format("MMM YYYY")}
                            </Text>
                          )}
                        </View>
                      )}
                      strokeWidth={2}
                      strokeColor="#1a1a1a"
                    />
                    <PieChartLegend
                      data={pieChartData}
                      onLegendPress={handlePieChartPress}
                      selectedIndex={expensePieChartFocusedIndex}
                    />
                  </>
                ) : (
                  <View style={styles.placeholderContainer}>
                    <MaterialCommunityIcons
                      name="trending-down"
                      size={60}
                      color="#E74C3C"
                    />
                    <Text style={styles.placeholderText}>
                      No expense data for this month.
                    </Text>
                  </View>
                )}
              </BlurView>
            </View>
          </Animated.View>

          {/* Income Pie Chart */}
          <Animated.View
            style={[
              {
                transform: [
                  {
                    translateY: chartAnimated.interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0],
                    }),
                  },
                ],
                opacity: chartAnimated,
              },
            ]}
          >
            <View style={styles.pieChartHeader}>
              <View style={styles.pieChartTitleContainer}>
                <Text style={[styles.sectionTitle, { color: "#4ADE80" }]}>
                  Income Sources
                </Text>
                <TouchableOpacity
                  style={[
                    styles.monthSelectorButton,
                    {
                      borderColor: "#4ADE80",
                      backgroundColor: "rgba(74, 222, 128, 0.2)",
                    },
                  ]}
                  onPress={() => setShowMonthSelector(true)}
                >
                  <Text style={styles.monthSelectorButtonText}>
                    {moment(selectedMonth).format("MMM YYYY")}
                  </Text>
                  <Feather name="calendar" size={18} color="#4ADE80" />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.pieChartWrapper}>
              <BlurView intensity={30} style={styles.chartBlur}>
                {incomePieChartData.length > 0 ? (
                  <>
                    <PieChart
                      data={incomePieChartData}
                      donut
                      radius={90}
                      innerRadius={45}
                      focusOnPress
                      onPress={(item, index) =>
                        handleIncomePieChartPress(item, index)
                      }
                      centerLabelComponent={() => (
                        <View style={styles.chartCenter}>
                          <Text
                            style={[
                              styles.chartCenterTitle,
                              { color: "#4ADE80" },
                            ]}
                          >
                            {selectedIncomePieData
                              ? selectedIncomePieData.label
                              : "Total"}
                          </Text>
                          <AnimatedCounter
                            value={
                              selectedIncomePieData
                                ? selectedIncomePieData.value
                                : selectedMonthIncomeTotal
                            }
                            color="#4ADE80"
                            fontSize={16}
                          />
                          {selectedIncomePieData ? (
                            <Text
                              style={[
                                styles.chartCenterPercentage,
                                { color: "#4ADE80" },
                              ]}
                            >
                              {(
                                (selectedIncomePieData.value /
                                  (selectedMonthIncomeTotal || 1)) *
                                100
                              ).toFixed(1)}
                              %
                            </Text>
                          ) : (
                            <Text
                              style={[
                                styles.chartCenterPercentage,
                                { color: "#4ADE80" },
                              ]}
                            >
                              {moment(selectedMonth).format("MMM YYYY")}
                            </Text>
                          )}
                        </View>
                      )}
                      strokeWidth={2}
                      strokeColor="#1a1a1a"
                    />
                    <PieChartLegend
                      data={incomePieChartData}
                      onLegendPress={handleIncomePieChartPress}
                      selectedIndex={incomePieChartFocusedIndex}
                    />
                  </>
                ) : (
                  <View style={styles.placeholderContainer}>
                    <MaterialCommunityIcons
                      name="trending-up"
                      size={60}
                      color="#4ADE80"
                    />
                    <Text style={styles.placeholderText}>
                      No income data for this month.
                    </Text>
                  </View>
                )}
              </BlurView>
            </View>
          </Animated.View>

          {/* Animated Bar Chart */}
          <View style={styles.barChartHeader}>
            <Text style={styles.sectionTitle}>Income vs Expenses Trend</Text>
            <View style={styles.barChartLegend}>
              <View style={styles.barLegendItem}>
                <View
                  style={[
                    styles.barLegendColor,
                    { backgroundColor: "#2ECC71" },
                  ]}
                />
                <Text style={styles.barLegendText}>Income</Text>
              </View>
              <View style={styles.barLegendItem}>
                <View
                  style={[
                    styles.barLegendColor,
                    { backgroundColor: "#E74C3C" },
                  ]}
                />
                <Text style={styles.barLegendText}>Expenses</Text>
              </View>
            </View>
          </View>
          <Animated.View
            style={[
              styles.chartContainer,
              {
                transform: [
                  {
                    scale: chartAnimated.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.8, 1],
                    }),
                  },
                ],
                opacity: chartAnimated,
              },
            ]}
          >
            <BlurView intensity={30} style={styles.chartBlur}>
              <BarChart
                data={barChartData}
                barBorderRadius={8}
                yAxisLabel="₹"
                yAxisTextStyle={{ color: "#ccc", fontSize: 12 }}
                xAxisLabelTextStyle={{ color: "#ccc", fontSize: 12 }}
                noOfSections={4}
                yAxisThickness={0}
                xAxisThickness={0}
                isAnimated
                animationDuration={1500}
                yAxisLabelFormatter={formatYAxisLabel}
                showGradient
                onPress={(item, index) => handleBarChartPress(item, index)}
                pressEnabled={true}
                scrollToEnd={true}
                scrollAnimation={true}
              />
              {selectedBarData && (
                <View style={styles.barChartTooltip}>
                  <Text style={styles.barChartTooltipText}>
                    {selectedBarData.label}:{" "}
                    {formatCurrency(selectedBarData.value)}
                  </Text>
                  <Text style={styles.barChartTooltipSubtext}>
                    {selectedBarData.transactions?.length || 0} transactions
                  </Text>
                  <Text
                    style={[
                      styles.barChartTooltipType,
                      {
                        color:
                          selectedBarData.type === "income"
                            ? "#4ADE80"
                            : "#E74C3C",
                      },
                    ]}
                  >
                    {selectedBarData.type === "income"
                      ? "💰 Income"
                      : "💸 Expenses"}
                  </Text>
                </View>
              )}
            </BlurView>
          </Animated.View>

          {/* Recent Transactions */}
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          {transactions.slice(0, 5).map((transaction, index) => (
            <TransactionItem
              key={transaction.id}
              item={transaction}
              index={index}
            />
          ))}

          {transactions.length === 0 && (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="credit-card-off"
                size={60}
                color="#8899A6"
              />
              <Text style={styles.emptyText}>No transactions yet.</Text>
              <Text style={styles.emptySubtext}>
                Start by adding your first transaction!
              </Text>
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      )}
      <AddTransactionFAB />

      {/* Chart Details Modals */}
      {selectedExpensePieData && (
        <ChartDetailsModal
          data={selectedExpensePieData}
          type="pie"
          chartType="expense"
          onClose={() => {
            setSelectedExpensePieData(null);
            setExpensePieChartFocusedIndex(-1);
          }}
        />
      )}

      {selectedIncomePieData && (
        <ChartDetailsModal
          data={selectedIncomePieData}
          type="pie"
          chartType="income"
          onClose={() => {
            setSelectedIncomePieData(null);
            setIncomePieChartFocusedIndex(-1);
          }}
        />
      )}

      {selectedBarData && (
        <ChartDetailsModal
          data={selectedBarData}
          type="bar"
          chartType={selectedBarData.type}
          onClose={() => {
            setSelectedBarData(null);
            setBarChartFocusedIndex(-1);
          }}
        />
      )}

      {/* Month Selector Modal */}
      <MonthSelector />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Particle Animation Styles
  particleContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  particle: {
    position: "absolute",
    borderRadius: 10,
  },

  // Header Styles
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 40 : 20,
    paddingBottom: 15,
    marginTop: Platform.OS === "android" ? 10 : 0,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greetingContainer: {
    flex: 1,
  },
  greetingText: {
    fontSize: 16,
    color: "#8899A6",
    marginBottom: 4,
  },
  userName: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 4,
  },
  timeText: {
    fontSize: 14,
    color: "#60A5FA",
    fontWeight: "600",
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconButton: {
    marginLeft: 15,
    borderRadius: 25,
    overflow: "hidden",
  },
  iconGradient: {
    width: 45,
    height: 45,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  premiumBadge: {
    position: "absolute",
    right: 2,
    top: 2,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  notificationButton: {
    position: "relative",
  },
  notificationBadge: {
    position: "absolute",
    right: 8,
    top: 8,
    backgroundColor: "#FF3B30",
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#071B26",
  },

  // Loading Styles
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#8899A6",
    fontSize: 16,
    marginTop: 20,
    fontWeight: "500",
  },

  // Section Styles
  sectionTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 20,
    marginTop: 25,
    paddingHorizontal: 20,
    textShadowColor: "rgba(96, 165, 250, 0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },

  // Summary Container
  summaryContainer: {
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  // Stat Card Styles
  statCard: {
    width: "48%",
    borderRadius: 20,
    overflow: "hidden",
  },
  statCardInner: {
    borderRadius: 20,
    overflow: "hidden",
  },
  statCardGradient: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.05)",
    position: "relative",
  },
  statCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  statCardGlow: {
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.6,
  },
  statTitle: {
    color: "#ccc",
    fontSize: 14,
    marginBottom: 8,
    fontWeight: "600",
  },

  // Pie Chart Header
  pieChartHeader: {
    paddingHorizontal: 20,
    marginBottom: 20,
    marginTop: 25,
  },
  pieChartTitleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
  },
  monthSelectorButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(96, 165, 250, 0.2)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#60A5FA",
    shadowColor: "#60A5FA",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
    marginLeft: 10,
  },
  monthSelectorButtonText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    marginRight: 6,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  // Month Selector Modal Styles
  monthSelectorOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1001,
  },
  monthSelectorBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  monthSelectorContainer: {
    width: "80%",
    maxHeight: "60%",
    backgroundColor: "rgba(15,20,30,0.95)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.3)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  monthSelectorHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  monthSelectorTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  monthSelectorClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  monthSelectorList: {
    maxHeight: 300,
    padding: 10,
  },
  monthSelectorItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    marginVertical: 2,
    borderRadius: 10,
    backgroundColor: "transparent",
  },
  monthSelectorItemSelected: {
    backgroundColor: "rgba(96, 165, 250, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.4)",
  },
  monthSelectorItemText: {
    color: "#ccc",
    fontSize: 16,
    fontWeight: "500",
  },
  monthSelectorItemTextSelected: {
    color: "#fff",
    fontWeight: "600",
  },
  pieChartWrapper: {
    borderRadius: 20,
    marginHorizontal: 20,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.02)",
    minHeight: 220, // Ensure minimum height for proper layout
  },
  chartBlur: {
    padding: 25,
    flexDirection: "row",
    alignItems: "flex-start", // Align items to start for better vertical alignment
    borderRadius: 20,
    justifyContent: "space-between", // Better space distribution
  },
  chartCenter: {
    alignItems: "center",
  },
  chartCenterTitle: {
    color: "#8899A6",
    fontSize: 12,
    marginBottom: 4,
  },
  chartCenterPercentage: {
    color: "#60A5FA",
    fontSize: 10,
    fontWeight: "600",
    marginTop: 2,
  },
  chartContainer: {
    borderRadius: 20,
    marginHorizontal: 20,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.02)",
  },

  // Bar Chart Tooltip
  barChartTooltip: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "rgba(0,0,0,0.8)",
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  barChartTooltipText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  barChartTooltipSubtext: {
    color: "#8899A6",
    fontSize: 10,
    marginTop: 2,
  },
  barChartTooltipType: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 4,
  },

  // Bar Chart Header and Legend
  barChartHeader: {
    paddingHorizontal: 20,
    marginBottom: 15,
    marginTop: 25,
  },
  barChartLegend: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  barLegendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 15,
  },
  barLegendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  barLegendText: {
    color: "#ccc",
    fontSize: 13,
    fontWeight: "500",
  },

  // Legend Styles
  legendContainer: {
    marginLeft: 25,
    flex: 1,
    minWidth: 0, // Ensure proper flex behavior
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    padding: 8,
    borderRadius: 8,
    backgroundColor: "transparent",
    minHeight: 40, // Ensure consistent height
  },
  legendItemSelected: {
    backgroundColor: "rgba(96, 165, 250, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.3)",
  },
  legendColor: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 12,
    flexShrink: 0, // Prevent color indicator from shrinking
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  legendColorSelected: {
    shadowColor: "#60A5FA",
    shadowOpacity: 0.6,
    shadowRadius: 8,
    transform: [{ scale: 1.1 }],
  },
  legendTextContainer: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  legendText: {
    color: "#ccc",
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
    marginBottom: 2,
  },
  legendAmount: {
    color: "#60A5FA",
    fontSize: 11,
    fontWeight: "600",
    flexShrink: 1,
  },
  legendTextSelected: {
    color: "#fff",
    fontWeight: "600",
  },

  // Chart Details Modal Styles
  chartDetailsOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  overlayBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.8)",
  },
  chartDetailsContainer: {
    width: "85%",
    maxHeight: "70%",
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "rgba(15,20,30,0.95)",
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.3)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  chartDetailsContent: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: "transparent",
  },
  chartDetailsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  chartDetailsTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    flex: 1,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  chartDetailsAmount: {
    alignItems: "center",
    marginBottom: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(96, 165, 250, 0.1)",
    borderRadius: 10,
  },
  chartDetailsAmountText: {
    color: "#60A5FA",
    fontSize: 24,
    fontWeight: "bold",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  chartDetailsPercentage: {
    color: "#fff",
    fontSize: 14,
    marginTop: 5,
    fontWeight: "600",
  },
  chartDetailsSubtitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 15,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  chartDetailsTransactions: {
    maxHeight: 200,
  },
  chartDetailsTransaction: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  chartDetailsTransactionIcon: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    backgroundColor: "rgba(231, 76, 60, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  chartDetailsTransactionInfo: {
    flex: 1,
  },
  chartDetailsTransactionDesc: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  chartDetailsTransactionDate: {
    color: "#8899A6",
    fontSize: 12,
    marginTop: 2,
  },
  chartDetailsTransactionAmount: {
    color: "#E74C3C",
    fontSize: 14,
    fontWeight: "600",
  },
  noTransactionsText: {
    color: "#8899A6",
    fontSize: 14,
    textAlign: "center",
    fontStyle: "italic",
    paddingVertical: 20,
  },

  // Placeholder Styles
  placeholderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  placeholderText: {
    color: "#8899A6",
    fontSize: 16,
    marginTop: 15,
    textAlign: "center",
  },

  // Transaction Styles
  transactionItem: {
    marginBottom: 12,
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: "hidden",
  },
  transactionItemInner: {
    borderRadius: 16,
  },
  transactionBlur: {
    borderRadius: 16,
    overflow: "hidden",
  },
  transactionGradient: {
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  transactionIcon: {
    width: 45,
    height: 45,
    borderRadius: 25,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDesc: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  transactionDate: {
    color: "#8899A6",
    fontSize: 13,
  },
  transactionAmountContainer: {
    alignItems: "flex-end",
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  transactionIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },

  // Empty State Styles
  emptyContainer: {
    alignItems: "center",
    marginTop: 50,
    paddingHorizontal: 40,
  },
  emptyText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 15,
    textAlign: "center",
  },
  emptySubtext: {
    color: "#8899A6",
    fontSize: 16,
    marginTop: 8,
    textAlign: "center",
  },
});

export default DashboardScreen;
