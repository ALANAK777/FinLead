

**Objective:**
Identify, fix, and enhance the following issues in the application to improve functionality, reliability, and user experience.

---

### **Issues & Requirements**

1. **Budget Allocation Issue (Past Transactions)**

   * Transactions added with a **past date** are being saved correctly in the transactions list.
   * However, these transactions are **not getting allocated to their respective budgets**.
   * **Requirement:** Ensure that past-date transactions are properly mapped and reflected in the corresponding budgets.

2. **Editable Date for Scan & Voice Transactions**

   * Transactions created via **scan-based** and **voice-based** inputs have **non-editable dates**.
   * **Requirement:** Allow users to **modify the transaction date** after creation, similar to manual transactions.

3. **Privacy Policy Page (Minimal Level)**

   * The application currently lacks a privacy policy page.
   * **Requirement:** Add a **minimal yet proper Privacy Policy page** within the already exisited page.

4. **Bot Response Issue**

   * The bot sometimes **stops responding mid-way** or does not return complete or proper data.
   * **Requirement:** Debug and fix the bot response flow to ensure **full, consistent, and accurate responses** without interruption.

5. **Filter Option Toggle Issue**

   * When a filter option is selected and clicked again, it remains selected.
   * **Requirement:** Implement toggle behavior so that clicking an already selected filter **unselects it**.

---

### **Expected Outcome**

* All listed issues should be resolved.
* Features should work consistently across all input methods.
* Improved user experience and application reliability.


