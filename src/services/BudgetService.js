import moment from "moment";

/**
 * A service for handling complex budget-related calculations and logic.
 */
export const BudgetService = {
  /**
   * Calculates the spending progress for a given budget within a specific time frame.
   * @param {object} budget - The budget object from the database.
   * @param {Array<object>} transactions - A list of all user transactions.
   * @returns {{spentAmount: number, progress: number, remaining: number}} - An object with spending details.
   */
  calculateBudgetProgress: (budget, transactions) => {
    if (!budget || !transactions) {
      return { spentAmount: 0, progress: 0, remaining: 0 };
    }

    // Filter transactions to match the budget's category and date range
    const spentAmount = transactions
      .filter(
        (t) =>
          t.category_id === budget.category_id &&
          t.type === "expense" &&
          moment(t.transaction_date).isBetween(
            moment(budget.start_date),
            moment(budget.end_date),
            null,
            "[]"
          )
      )
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const progress = budget.amount > 0 ? spentAmount / budget.amount : 0;
    const remaining = budget.amount - spentAmount;

    return { spentAmount, progress, remaining };
  },

  /**
   * Checks if any budgets have exceeded their alert threshold.
   * @param {Array<object>} budgets - The user's list of budgets.
   * @param {Array<object>} transactions - The user's list of transactions.
   * @returns {Array<object>} A list of budgets that have triggered an alert.
   */
  checkBudgetAlerts: (budgets, transactions) => {
    const alerts = [];
    budgets.forEach((budget) => {
      const { progress } = this.calculateBudgetProgress(budget, transactions);
      if (progress >= budget.alert_threshold) {
        alerts.push({
          ...budget,
          progress,
        });
      }
    });
    return alerts;
  },
};
