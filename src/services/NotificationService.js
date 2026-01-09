import moment from "moment";

/**
 * A service for generating budget-related notifications and alerts.
 */
export const NotificationService = {
  /**
   * Analyzes budgets and transactions to generate relevant spending alerts.
   * @param {Array<object>} categoryBudgets - The user's list of category budgets.
   * @param {Array<object>} transactions - The user's list of transactions for the current month.
   * @param {Array<object>} budgetOverages - The user's list of budget overages.
   * @returns {Array<object>} A list of notification objects to be displayed.
   */
  generateSpendingAlerts: (categoryBudgets, transactions, budgetOverages = []) => {
    const alerts = [];
    const currentMonthTransactions = transactions.filter((t) =>
      moment(t.transaction_date).isSame(moment(), "month")
    );

    categoryBudgets.forEach((budget) => {
      // Calculate the total amount spent in this category for the current month
      const spentAmount = currentMonthTransactions
        .filter(
          (t) => t.category_id === budget.category_id && t.type === "expense"
        )
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const progress = budget.amount > 0 ? spentAmount / budget.amount : 0;

      // Check for budget overages for this category
      const categoryOverages = budgetOverages.filter(
        (overage) => overage.budget_id === budget.id &&
        moment(overage.month).isSame(moment(), "month")
      );

      const totalOverageFromBuffer = categoryOverages.reduce(
        (sum, overage) => sum + Number(overage.from_unallocated_funds), 0
      );

      let message = "";
      let level = "info"; // 'info', 'warning', 'danger'

      // Determine the highest threshold crossed
      if (progress >= 1) {
        const overageAmount = spentAmount - budget.amount;
        message = `You've exceeded your ${budget.categories.name} budget by ₹${overageAmount.toFixed(0)}!`;
        
        if (totalOverageFromBuffer > 0) {
          message += ` ₹${totalOverageFromBuffer.toFixed(0)} was automatically deducted from your unallocated buffer.`;
        }
        
        level = "danger";
      } else if (progress >= 0.75) {
        message = `You've spent 75% of your ${budget.categories.name} budget. Be mindful of your spending.`;
        level = "warning";
      } else if (progress >= 0.5) {
        message = `You're halfway through your ${budget.categories.name} budget for the month.`;
        level = "info";
      } else if (progress >= 0.25) {
        message = `You've spent 25% of your ${budget.categories.name} budget.`;
        level = "info";
      }
      // We can add more thresholds if needed

      if (message) {
        alerts.push({
          id: `budget-${budget.id}`,
          message,
          level,
          progress,
          overage: progress >= 1 ? spentAmount - budget.amount : 0,
          bufferUsed: totalOverageFromBuffer,
        });
      }
    });

    return alerts;
  },

  /**
   * Generates notifications specifically for budget overages that used unallocated buffer.
   * @param {Array<object>} budgetOverages - Recent budget overages.
   * @param {Array<object>} categoryBudgets - The user's category budgets for context.
   * @returns {Array<object>} A list of overage notification objects.
   */
  generateOverageAlerts: (budgetOverages, categoryBudgets) => {
    const alerts = [];
    const currentMonth = moment().format("YYYY-MM");

    budgetOverages
      .filter(overage => moment(overage.month).format("YYYY-MM") === currentMonth)
      .forEach((overage) => {
        const budget = categoryBudgets.find(b => b.id === overage.budget_id);
        if (!budget) return;

        alerts.push({
          id: `overage-${overage.id}`,
          message: `Budget exceeded: ₹${Number(overage.from_unallocated_funds).toFixed(0)} was deducted from your unallocated buffer for ${budget.categories?.name || 'category'} overspending.`,
          level: "warning",
          type: "overage",
          amount: Number(overage.from_unallocated_funds),
          category: budget.categories?.name,
          timestamp: overage.created_at,
        });
      });

    return alerts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  },
};
