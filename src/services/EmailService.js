import * as MailComposer from "expo-mail-composer";
import { openComposer } from "react-native-email-link";
import { Alert, Platform } from "react-native";

/**
 * A service to handle email functionality for sending reports
 */
export const EmailService = {
  /**
   * Validates if the provided email address is in a valid format
   * @param {string} email - The email address to validate
   * @returns {boolean} True if email is valid, false otherwise
   */
  validateEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Checks if email functionality is available on the device
   * @returns {Promise<boolean>} True if email is available, false otherwise
   */
  isEmailAvailable: async () => {
    try {
      if (Platform.OS === "web") {
        return true; // Web browsers can handle mailto links
      }

      // Check if expo-mail-composer is available
      const isAvailable = await MailComposer.isAvailableAsync();
      return isAvailable;
    } catch (error) {
      console.log("MailComposer not available, falling back to email link");
      return true; // Fallback to react-native-email-link
    }
  },

  /**
   * Sends a PDF report via email
   * @param {string} recipientEmail - The email address to send the report to
   * @param {string} pdfUri - The URI of the PDF file to attach
   * @param {object} profile - User profile information
   * @param {Array} transactions - Transaction data for the report
   * @returns {Promise<boolean>} True if email was sent successfully, false otherwise
   */
  sendReportByEmail: async (recipientEmail, pdfUri, profile, transactions) => {
    try {
      // Validate email first
      if (!EmailService.validateEmail(recipientEmail)) {
        Alert.alert("Invalid Email", "Please enter a valid email address.");
        return false;
      }

      // Check if email is available
      const isAvailable = await EmailService.isEmailAvailable();
      if (!isAvailable) {
        Alert.alert(
          "Email Not Available",
          "Email functionality is not available on this device."
        );
        return false;
      }

      const subject = "FinTrack AI - Transaction Statement";
      const body = `
Dear Recipient,

Please find attached your transaction statement generated from FinTrack AI.

Report Details:
- Account Holder: ${profile?.full_name || "N/A"}
- Generated On: ${new Date().toLocaleDateString()}
- Total Transactions: ${transactions.length}

Best regards,
FinTrack AI Team
      `.trim();

      try {
        // Try to use expo-mail-composer first (preferred method)
        const isMailAvailable = await MailComposer.isAvailableAsync();

        if (isMailAvailable) {
          const result = await MailComposer.composeAsync({
            recipients: [recipientEmail],
            subject: subject,
            body: body,
            attachments: [pdfUri],
          });

          if (result.status === MailComposer.MailComposerStatus.SENT) {
            Alert.alert("Success", "Email sent successfully!");
            return true;
          } else if (
            result.status === MailComposer.MailComposerStatus.CANCELLED
          ) {
            Alert.alert("Cancelled", "Email sending was cancelled.");
            return false;
          } else {
            throw new Error("Email sending failed");
          }
        } else {
          throw new Error("Mail composer not available");
        }
      } catch (mailComposerError) {
        console.log(
          "MailComposer failed, trying email-link fallback:",
          mailComposerError
        );

        // Fallback to react-native-email-link
        try {
          await openComposer({
            to: recipientEmail,
            subject: subject,
            body:
              body +
              "\n\nNote: Please manually attach the PDF file from your downloads/share folder.",
          });

          Alert.alert(
            "Email Client Opened",
            "Your email client has been opened. Please manually attach the PDF file if needed."
          );
          return true;
        } catch (emailLinkError) {
          console.error("Email link also failed:", emailLinkError);
          throw new Error("Both email methods failed");
        }
      }
    } catch (error) {
      console.error("Error sending email:", error);
      Alert.alert(
        "Email Error",
        "Failed to send email. Please make sure you have an email app configured on your device."
      );
      return false;
    }
  },

  /**
   * Opens the default email client with pre-filled content (without attachment)
   * @param {string} recipientEmail - The email address to send to
   * @param {object} profile - User profile information
   * @param {Array} transactions - Transaction data for the report
   * @returns {Promise<boolean>} True if email client was opened successfully
   */
  openEmailClient: async (recipientEmail, profile, transactions) => {
    try {
      if (!EmailService.validateEmail(recipientEmail)) {
        Alert.alert("Invalid Email", "Please enter a valid email address.");
        return false;
      }

      const subject = "FinTrack AI - Transaction Statement";
      const body = `
Dear Recipient,

Please find your transaction statement details below:

Report Details:
- Account Holder: ${profile?.full_name || "N/A"}
- Generated On: ${new Date().toLocaleDateString()}
- Total Transactions: ${transactions.length}

For the complete PDF report, please use the "Generate & Share PDF" option and manually attach the file.

Best regards,
FinTrack AI Team
      `.trim();

      await openComposer({
        to: recipientEmail,
        subject: subject,
        body: body,
      });

      return true;
    } catch (error) {
      console.error("Error opening email client:", error);
      Alert.alert(
        "Email Error",
        "Failed to open email client. Please make sure you have an email app configured on your device."
      );
      return false;
    }
  },

  /**
   * Automatically sends a PDF report via email to the user's own email address
   * @param {string} pdfUri - The URI of the PDF file to attach
   * @param {object} profile - User profile information
   * @param {Array} transactions - Transaction data for the report
   * @param {object} user - User object from authentication context
   * @returns {Promise<boolean>} True if email was sent successfully, false otherwise
   */
  sendReportAutomatically: async (pdfUri, profile, transactions, user) => {
    try {
      const userEmail = user?.email;

      if (!userEmail) {
        Alert.alert(
          "Email Not Available",
          "Your account email is not available. Please ensure you're signed in with an email account."
        );
        return false;
      }

      // Validate the user's email
      if (!EmailService.validateEmail(userEmail)) {
        Alert.alert(
          "Invalid Email",
          "Your account email address appears to be invalid. Please contact support."
        );
        return false;
      }

      // Check if email is available
      const isAvailable = await EmailService.isEmailAvailable();
      if (!isAvailable) {
        Alert.alert(
          "Email Not Available",
          "Email functionality is not available on this device."
        );
        return false;
      }

      const subject = "FinTrack AI - Your Transaction Statement";
      const body = `
Hello ${profile?.full_name || "User"},

Your transaction statement has been generated successfully! Please find it attached to this email.

Report Details:
- Account Holder: ${profile?.full_name || "N/A"}
- Generated On: ${new Date().toLocaleDateString()}
- Total Transactions: ${transactions.length}
- Report Period: ${
        transactions.length > 0
          ? `${new Date(
              Math.min(...transactions.map((t) => new Date(t.transaction_date)))
            ).toLocaleDateString()} to ${new Date(
              Math.max(...transactions.map((t) => new Date(t.transaction_date)))
            ).toLocaleDateString()}`
          : "No transactions in selected period"
      }

This report contains a comprehensive breakdown of your financial transactions and can be used for personal records, tax purposes, or financial planning.

Best regards,
FinTrack AI Team

---
This email was automatically generated by FinTrack AI.
      `.trim();

      try {
        // Try to use expo-mail-composer first (preferred method)
        const isMailAvailable = await MailComposer.isAvailableAsync();

        if (isMailAvailable) {
          const result = await MailComposer.composeAsync({
            recipients: [userEmail],
            subject: subject,
            body: body,
            attachments: [pdfUri],
          });

          if (result.status === MailComposer.MailComposerStatus.SENT) {
            Alert.alert(
              "Email Sent Successfully!",
              `Your transaction report has been sent to ${userEmail}`
            );
            return true;
          } else if (
            result.status === MailComposer.MailComposerStatus.CANCELLED
          ) {
            Alert.alert("Cancelled", "Email sending was cancelled.");
            return false;
          } else {
            throw new Error("Email sending failed");
          }
        } else {
          throw new Error("Mail composer not available");
        }
      } catch (mailComposerError) {
        console.log(
          "MailComposer failed, trying email-link fallback:",
          mailComposerError
        );

        // Fallback to react-native-email-link
        try {
          await openComposer({
            to: userEmail,
            subject: subject,
            body:
              body +
              "\n\nNote: Please manually attach the PDF file from your downloads/share folder.",
          });

          Alert.alert(
            "Email Client Opened",
            `Your email client has been opened with the report details. The email will be sent to ${userEmail}. Please manually attach the PDF file if needed.`
          );
          return true;
        } catch (emailLinkError) {
          console.error("Email link also failed:", emailLinkError);
          throw new Error("Both email methods failed");
        }
      }
    } catch (error) {
      console.error("Error sending automatic email:", error);
      Alert.alert(
        "Email Error",
        "Failed to send the report automatically. Please try the manual email option or make sure you have an email app configured on your device."
      );
      return false;
    }
  },
};
