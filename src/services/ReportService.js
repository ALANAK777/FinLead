import moment from "moment";

/**
 * A service for generating financial reports from transaction data.
 */
export const ReportService = {
  /**
   * Generates a simple text-based summary report for a given period.
   * @param {Array<object>} transactions - The list of transactions to include in the report.
   * @param {'monthly' | 'weekly'} period - The time period for the report.
   * @returns {string} A formatted string containing the financial summary.
   */
  generateTextSummary: (transactions, period = "monthly") => {
    const title = `Your ${
      period.charAt(0).toUpperCase() + period.slice(1)
    } Financial Summary`;

    const income = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const expense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const balance = income - expense;

    const topExpense = transactions
      .filter((t) => t.type === "expense")
      .sort((a, b) => b.amount - a.amount)[0];

    let report = `${title}\n`;
    report += "----------------------------------\n";
    report += `Total Income: ₹${income.toFixed(2)}\n`;
    report += `Total Expenses: ₹${expense.toFixed(2)}\n`;
    report += `Net Balance: ₹${balance.toFixed(2)}\n`;
    report += "----------------------------------\n";
    if (topExpense) {
      report += `Largest Expense: ₹${topExpense.amount} on "${
        topExpense.description
      }" in the ${topExpense.categories?.name || "Other"} category.\n`;
    }
    report += `Report Generated: ${moment().format("MMM DD, YYYY")}\n`;

    return report;
  },
};
