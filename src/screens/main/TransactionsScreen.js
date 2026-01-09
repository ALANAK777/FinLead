import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useTransactions } from "../../hooks/useTransactions";
import moment from "moment";
import FilterModal from "../../components/transactions/FilterModal";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import { COLORS } from "../../constants/colors";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
};

const InputMethodButton = ({ method, icon, color, description, onPress }) => (
  <TouchableOpacity
    style={[styles.inputMethodButton, { borderColor: color }]}
    onPress={onPress}
  >
    <View style={[styles.inputMethodIconContainer, { backgroundColor: color }]}>
      <Feather name={icon} size={24} color="#fff" />
    </View>
    <View style={styles.inputMethodContent}>
      <Text style={styles.inputMethodText}>{method}</Text>
      <Text style={styles.inputMethodSubtext}>{description}</Text>
    </View>
    <Feather name="chevron-right" size={20} color="#8899A6" />
  </TouchableOpacity>
);

const TransactionItem = ({ item }) => {
  const getTransactionIcon = (type) => {
    switch (type) {
      case "income":
        return "arrow-down-left";
      case "expense":
        return "arrow-up-right";
      default:
        return "arrow-up-right";
    }
  };

  const getTransactionColor = (type) => {
    switch (type) {
      case "income":
        return "#2ECC71";
      case "expense":
        return "#E74C3C";
      default:
        return "#E74C3C";
    }
  };

  return (
    <View style={styles.transactionItem}>
      <View style={styles.transactionIcon}>
        <Feather
          name={getTransactionIcon(item.type)}
          size={20}
          color={getTransactionColor(item.type)}
        />
      </View>
      <View style={styles.transactionDetails}>
        <Text style={styles.transactionDesc}>
          {item.description || "Transaction"}
        </Text>
        <Text style={styles.transactionCategory}>
          {item.categories?.name || "Uncategorized"}
        </Text>
        <Text style={styles.transactionDate}>
          {moment(item.transaction_date).format("MMM DD, YYYY")}
        </Text>
      </View>
      <Text
        style={[
          styles.transactionAmount,
          { color: getTransactionColor(item.type) },
        ]}
      >
        {formatCurrency(item.amount)}
      </Text>
    </View>
  );
};

const TransactionsScreen = ({ navigation }) => {
  const { transactions, loading, refresh } = useTransactions();
  const [searchTerm, setSearchTerm] = useState("");
  const [isFilterModalVisible, setFilterModalVisible] = useState(false);
  const [activeFilters, setActiveFilters] = useState({});

  // Refresh transactions when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      refresh();
    }, [refresh])
  );

  const processedTransactions = useMemo(() => {
    return transactions
      .filter((t) => {
        // Search filter
        if (!searchTerm) return true;
        return t.description.toLowerCase().includes(searchTerm.toLowerCase());
      })
      .filter((t) => {
        // Advanced filters from the modal
        if (
          activeFilters.categoryId &&
          t.category_id !== activeFilters.categoryId
        )
          return false;
        if (
          activeFilters.minAmount &&
          Number(t.amount) < Number(activeFilters.minAmount)
        )
          return false;
        if (
          activeFilters.maxAmount &&
          Number(t.amount) > Number(activeFilters.maxAmount)
        )
          return false;
        if (
          activeFilters.startDate &&
          moment(t.transaction_date).isBefore(activeFilters.startDate)
        )
          return false;
        if (
          activeFilters.endDate &&
          moment(t.transaction_date).isAfter(activeFilters.endDate)
        )
          return false;
        return true;
      })
      .sort(
        (a, b) => new Date(b.transaction_date) - new Date(a.transaction_date)
      ); // Default sort by date
  }, [transactions, searchTerm, activeFilters]);

  const handleApplyFilters = (filters) => {
    setActiveFilters(filters);
    setFilterModalVisible(false);
  };

  return (
    <ScreenWrapper style={styles.container}>
      <Text style={styles.headerTitle}>All Transactions</Text>

      <View style={styles.searchContainer}>
        <Feather
          name="search"
          size={20}
          color="#8899A6"
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by description..."
          placeholderTextColor="#8899A6"
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
        <TouchableOpacity
          style={styles.filterIcon}
          onPress={() => setFilterModalVisible(true)}
        >
          <Feather name="filter" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#fff"
          style={{ marginTop: 50 }}
        />
      ) : (
        <FlatList
          data={processedTransactions}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => <TransactionItem item={item} />}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              {loading ? null : (
                <>
                  <Feather
                    name="list"
                    size={64}
                    color="#8899A6"
                    style={{ marginBottom: 16 }}
                  />
                  <Text style={styles.emptyText}>
                    {transactions.length === 0
                      ? "No transactions yet"
                      : "No transactions found"}
                  </Text>
                  <Text style={styles.emptySubText}>
                    {transactions.length === 0
                      ? "Choose how you'd like to add your transaction"
                      : "Try adjusting your search or filters"}
                  </Text>
                  {transactions.length === 0 && (
                    <View style={styles.inputMethodsContainer}>
                      <InputMethodButton
                        method="Voice Input"
                        icon="mic"
                        color={COLORS.primary}
                        description="Speak naturally"
                        onPress={() => navigation.navigate("VoiceInput")}
                      />
                      <InputMethodButton
                        method="Scan Receipt"
                        icon="camera"
                        color={COLORS.primary}
                        description="Take a photo"
                        onPress={() => navigation.navigate("CameraInput")}
                      />
                      <InputMethodButton
                        method="Manual Entry"
                        icon="edit-3"
                        color={COLORS.primary}
                        description="Type details"
                        onPress={() => navigation.navigate("AddTransaction")}
                      />
                    </View>
                  )}
                </>
              )}
            </View>
          }
        />
      )}
      <FilterModal
        isVisible={isFilterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        onApply={handleApplyFilters}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20 },
  headerTitle: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginVertical: 20,
    marginTop: 10,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 15,
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, height: 50, color: "#fff", fontSize: 16 },
  filterIcon: { padding: 10 },
  transactionItem: {
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 15,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  transactionDetails: { flex: 1 },
  transactionDesc: { color: "#fff", fontSize: 16, fontWeight: "500" },
  transactionCategory: { color: "#8899A6", fontSize: 12, marginTop: 2 },
  transactionDate: { color: "#8899A6", fontSize: 12, marginTop: 2 },
  transactionAmount: { fontSize: 16, fontWeight: "bold" },
  emptyContainer: { alignItems: "center", marginTop: 80 },
  emptyText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  emptySubText: {
    color: "#8899A6",
    fontSize: 14,
    marginTop: 5,
    textAlign: "center",
    marginBottom: 30,
  },
  inputMethodsContainer: {
    flexDirection: "column",
    alignItems: "center",
    width: "100%",
    paddingHorizontal: 20,
    gap: 15,
  },
  inputMethodButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 15,
    padding: 20,
    width: "100%",
    borderWidth: 2,
    borderColor: "transparent",
    minHeight: 80,
  },
  inputMethodIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  inputMethodContent: {
    flex: 1,
  },
  inputMethodText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  inputMethodSubtext: {
    color: "#8899A6",
    fontSize: 14,
    lineHeight: 18,
  },
});

export default TransactionsScreen;
