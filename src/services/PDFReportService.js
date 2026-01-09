import moment from "moment";

/**
 * A service to generate an HTML string for a financial statement PDF.
 */
export const PDFReportService = {
  /**
   * Generates the HTML content for a transaction statement.
   * @param {object} profile - The user's profile data.
   * @param {Array<object>} transactions - The list of transactions to include in the report.
   * @param {Array<object>} budgets - The list of category budgets.
   * @returns {string} A string of HTML representing the report.
   */
  generateHTML: (profile, transactions, budgets = []) => {
    const now = moment().format("MMMM Do YYYY, h:mm:ss a");
    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    // Calculate budget performance
    const budgetRows = budgets
      .map((budget) => {
        const spent = transactions
          .filter(
            (t) => t.category_id === budget.category_id && t.type === "expense"
          )
          .reduce((sum, t) => sum + Number(t.amount), 0);

        const percentage = Math.min((spent / budget.amount) * 100, 100);
        const isOverBudget = spent > budget.amount;
        const color = isOverBudget
          ? "#EF4444"
          : percentage > 80
          ? "#F59E0B"
          : "#10B981";

        return `
        <div class="budget-item">
          <div class="budget-header">
            <span class="budget-name">${
              budget.categories?.name || "Unknown Category"
            }</span>
            <span class="budget-values">₹${spent.toFixed(
              0
            )} / ₹${budget.amount.toFixed(0)}</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width: ${percentage}%; background-color: ${color};"></div>
          </div>
        </div>
      `;
      })
      .join("");

    // Map transactions to HTML table rows
    const transactionRows = transactions
      .map(
        (t) => `
        <tr class="transaction-row">
          <td>${moment(t.transaction_date).format("DD MMM YYYY")}</td>
          <td>${t.description}</td>
          <td>${t.categories?.name || "N/A"}</td>
          <td class="amount ${
            t.type === "income" ? "income-text" : "expense-text"
          }">
            ${t.type === "income" ? "+" : "-"}₹${t.amount.toFixed(2)}
          </td>
        </tr>
      `
      )
      .join("");

    // The complete HTML structure for the PDF
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
            
            body {
              font-family: 'Inter', Helvetica, Arial, sans-serif;
              color: #1F2937;
              line-height: 1.5;
              margin: 0;
              padding: 40px;
              background-color: #fff;
            }

            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 40px;
              border-bottom: 2px solid #F3F4F6;
              padding-bottom: 20px;
            }

            .brand h1 {
              color: #2563EB;
              font-size: 24px;
              margin: 0;
              font-weight: 800;
            }

            .brand p {
              color: #6B7280;
              font-size: 12px;
              margin: 4px 0 0 0;
            }

            .report-meta {
              text-align: right;
            }

            .report-meta h2 {
              font-size: 18px;
              margin: 0;
              color: #111827;
            }

            .report-meta p {
              color: #6B7280;
              font-size: 12px;
              margin: 4px 0 0 0;
            }

            .user-info {
              margin-bottom: 30px;
              padding: 20px;
              background-color: #F9FAFB;
              border-radius: 12px;
              border: 1px solid #E5E7EB;
            }

            .user-info p {
              margin: 4px 0;
              font-size: 14px;
            }

            .summary-cards {
              display: flex;
              gap: 20px;
              margin-bottom: 40px;
            }

            .card {
              flex: 1;
              padding: 20px;
              border-radius: 12px;
              border: 1px solid #E5E7EB;
              background: #fff;
            }

            .card-title {
              font-size: 12px;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              color: #6B7280;
              margin-bottom: 8px;
              font-weight: 600;
            }

            .card-value {
              font-size: 24px;
              font-weight: 700;
              color: #111827;
            }

            .income-text { color: #10B981; }
            .expense-text { color: #EF4444; }

            .section-title {
              font-size: 18px;
              font-weight: 700;
              margin-bottom: 20px;
              color: #111827;
              display: flex;
              align-items: center;
              gap: 8px;
            }

            .budget-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 20px;
              margin-bottom: 40px;
            }

            .budget-item {
              margin-bottom: 16px;
            }

            .budget-header {
              display: flex;
              justify-content: space-between;
              margin-bottom: 6px;
              font-size: 14px;
            }

            .budget-name {
              font-weight: 500;
            }

            .budget-values {
              color: #6B7280;
              font-size: 12px;
            }

            .progress-bar-bg {
              height: 8px;
              background-color: #F3F4F6;
              border-radius: 4px;
              overflow: hidden;
            }

            .progress-bar-fill {
              height: 100%;
              border-radius: 4px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 14px;
            }

            th {
              text-align: left;
              padding: 12px 16px;
              background-color: #F9FAFB;
              color: #6B7280;
              font-weight: 600;
              font-size: 12px;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              border-bottom: 1px solid #E5E7EB;
            }

            td {
              padding: 16px;
              border-bottom: 1px solid #F3F4F6;
              color: #374151;
            }

            .transaction-row:last-child td {
              border-bottom: none;
            }

            .amount {
              font-weight: 600;
              font-family: monospace;
            }

            .footer {
              margin-top: 60px;
              padding-top: 20px;
              border-top: 1px solid #E5E7EB;
              text-align: center;
              color: #9CA3AF;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="brand">
              <h1>Finlead</h1>
              <p>Financial Report</p>
            </div>
            <div class="report-meta">
              <h2>Transaction Statement</h2>
              <p>Generated on ${moment().format("MMM DD, YYYY")}</p>
            </div>
          </div>

          <div class="user-info">
            <p><strong>Prepared for:</strong> ${
              profile?.full_name || "Valued User"
            }</p>
            <p><strong>Email:</strong> ${profile?.email || "N/A"}</p>
          </div>

          <div class="summary-cards">
            <div class="card">
              <div class="card-title">Total Income</div>
              <div class="card-value income-text">₹${totalIncome.toFixed(
                2
              )}</div>
            </div>
            <div class="card">
              <div class="card-title">Total Expenses</div>
              <div class="card-value expense-text">₹${totalExpense.toFixed(
                2
              )}</div>
            </div>
            <div class="card">
              <div class="card-title">Net Balance</div>
              <div class="card-value">₹${(totalIncome - totalExpense).toFixed(
                2
              )}</div>
            </div>
          </div>

          ${
            budgets.length > 0
              ? `
            <h3 class="section-title">Budget Analysis</h3>
            <div style="margin-bottom: 40px;">
              ${budgetRows}
            </div>
          `
              : ""
          }

          <h3 class="section-title">Transaction History</h3>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              ${transactionRows}
            </tbody>
          </table>

          <div class="footer">
            <p>Generated by Finlead AI • Your Personal Finance Assistant</p>
          </div>
        </body>
      </html>
    `;
  },
};
