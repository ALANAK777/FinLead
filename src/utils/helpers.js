/**
 * Formats a number into a currency string for the Indian Rupee (INR).
 * @param {number} amount - The numerical amount to format.
 * @returns {string} A formatted currency string (e.g., "₹5,000").
 */
export const formatCurrency = (amount) => {
  if (typeof amount !== "number") {
    amount = 0;
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0, // No decimal places for cleaner display
  }).format(amount);
};

/**
 * Capitalizes the first letter of a string.
 * @param {string} s - The string to capitalize.
 * @returns {string} The capitalized string.
 */
export const capitalize = (s) => {
  if (typeof s !== "string" || s.length === 0) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
};
