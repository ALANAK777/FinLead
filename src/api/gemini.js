import * as FileSystem from "expo-file-system/legacy";
import Environment from "../config/environment";

const API_KEY = Environment.GEMINI_API_KEY;
const SPEECH_API_KEY = Environment.GOOGLE_SPEECH_API_KEY;

if (!API_KEY && !Environment.IS_PRODUCTION) {
  console.warn(
    "⚠️ Gemini API Key is missing. Please add GEMINI_API_KEY to your .env file"
  );
}

if (!SPEECH_API_KEY && !Environment.IS_PRODUCTION) {
  console.warn(
    "⚠️ Google Speech API Key is missing. Voice transcription will use fallback method."
  );
}

if (!API_KEY && Environment.IS_PRODUCTION) {
  throw new Error("Gemini API Key is required in production environment.");
}

const API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/";

const transactionSchema = {
  type: "OBJECT",
  properties: {
    amount: {
      type: "NUMBER",
      description: "The total amount of the transaction.",
    },
    description: {
      type: "STRING",
      description:
        "A brief description, usually the name of the store or item.",
    },
    category: {
      type: "STRING",
      description: "The most relevant category for the transaction.",
    },
    type: {
      type: "STRING",
      description:
        "Transaction type: 'expense' for money spent/lost, 'income' for money received/earned",
    },
    date: {
      type: "STRING",
      description:
        "The date when the transaction occurred in ISO format (YYYY-MM-DDTHH:mm:ss.sssZ)",
    },
  },
  required: ["amount", "description", "category", "type", "date"],
};

export const parseImageToTransaction = async (base64Image, categories) => {
  if (
    !API_KEY ||
    API_KEY === "YOUR_GEMINI_API_KEY_HERE" ||
    API_KEY === undefined ||
    API_KEY === "undefined"
  ) {
    console.error("Gemini API Key not configured");
    return null;
  }

  const API_URL = `${API_BASE_URL}gemini-2.5-flash:generateContent?key=${API_KEY}`;
  const categoryNames = categories.map((c) => c.name).join(", ");

  // Get current date for fallback when no date is found on bill
  const today = new Date();
  const todayISO = today.toISOString();
  const todayFormatted = today.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const prompt = `
    You are an expert receipt scanner and financial calculator. Analyze this image and perform OCR.
    
    IMPORTANT CONTEXT: Today is ${todayFormatted} (${todayISO})
    
    Extract and calculate:
    1. **The Total Amount:** - Look for "Total", "Grand Total", "Amount Due", "Net Amount", "Final Amount"
       - If you see discounts, taxes, or tips, calculate the final amount
       - Handle currency conversions (lakhs, crores, thousands)
       - Return the actual amount paid by the customer
    
    2. **The Description:** - Find merchant/store name or main purchase item
       - Include relevant calculation details if applicable
    
    3. **The Category:** - Choose from: ${categoryNames}
       - Select the most appropriate category for the purchase/transaction
    
    4. **The Type:** Usually 'expense' for receipts, but check for refunds/returns
    
    5. **The Date:** Extract the transaction date from the bill/receipt:
       - Look for date fields like "Date:", "Transaction Date:", "Bill Date:", "Invoice Date:"
       - Common date formats: DD/MM/YYYY, MM/DD/YYYY, DD-MM-YYYY, YYYY-MM-DD
       - Handle different languages (Tamil, Hindi, English date formats)
       - If bill shows time, include it in the extraction
       - If NO DATE is found on the bill, use TODAY's date: ${todayISO}
       - Convert extracted date to ISO format (YYYY-MM-DDTHH:mm:ss.sssZ)
       - If only date without time is found, use 12:00:00 as default time
       - Never return future dates - if detected, use today instead
    
    Examples of calculations:
    - If receipt shows ₹1000 - 10% discount = ₹900 final → amount: 900
    - If receipt shows $50 + $5 tip = $55 → amount: 55
    - If medical bill ₹2L with 80% insurance → amount: 40000 (user's 20%)
    
    Examples of date extraction:
    - Bill shows "Date: 15/09/2025" → "2025-09-15T12:00:00.000Z"
    - Bill shows "Invoice Date: 14-Sep-2025 2:30 PM" → "2025-09-14T14:30:00.000Z"
    - Bill shows "दिनांक: 10/09/2025" → "2025-09-10T12:00:00.000Z"
    - No date found on bill → use today: ${todayISO}
    
    Return ONLY a valid JSON object:
    {
      "amount": number (calculated final amount),
      "description": "string",
      "category": "string", 
      "type": "expense" or "income",
      "date": "ISO date string (extracted from bill or today if not found)"
    }
  `;

  const requestBody = {
    contents: [
      {
        parts: [
          { text: prompt },
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      topK: 32,
      topP: 1,
      maxOutputTokens: 2048,
    },
  };

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Gemini API Error:", errorText);
      throw new Error(
        `API request failed with status ${response.status}: ${errorText}`
      );
    }

    const data = await response.json();

    if (
      !data.candidates ||
      !data.candidates[0] ||
      !data.candidates[0].content
    ) {
      console.error("❌ Unexpected Gemini response structure:", data);
      return null;
    }

    const jsonText = data.candidates[0].content.parts[0].text;
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("❌ No JSON found in response");
      return null;
    }

    const parsedData = JSON.parse(jsonMatch[0]);

    // Validate that we have a date field, if not, add today's date
    if (!parsedData.date) {
      parsedData.date = todayISO;
      console.log("📅 No date found in bill, using today's date");
    }

    return parsedData;
  } catch (error) {
    console.error("❌ Error parsing image with Gemini Vision:", error);
    return null;
  }
};

export const transcribeAndParseAudio = async (
  audioUri,
  categories,
  languageCode = "ta-IN"
) => {
  if (
    !API_KEY ||
    API_KEY === "YOUR_GEMINI_API_KEY_HERE" ||
    API_KEY === undefined ||
    API_KEY === "undefined"
  ) {
    console.error("Gemini API Key not configured");
    return null;
  }

  try {
    const base64Audio = await convertAudioToBase64(audioUri);
    if (!base64Audio) {
      console.error("❌ Failed to convert audio to base64");
      return null;
    }

    // Use Gemini 2.5 Flash for direct audio processing
    const API_URL = `${API_BASE_URL}gemini-2.5-flash:generateContent?key=${API_KEY}`;
    const categoryNames = categories.map((c) => c.name).join(", ");

    const today = new Date();
    const todayISO = today.toISOString();
    const todayFormatted = today.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const prompt = `
      You are a smart multilingual financial assistant. Listen to this audio and extract the transaction details.
      The user selected language is: ${languageCode} (but they might speak mixed languages).
      
      IMPORTANT CONTEXT: Today is ${todayFormatted} (${todayISO})
      
      Extract and calculate:
      1. **Amount:** The final amount. Handle currency words (lakh, crore, aayiram).
      2. **Description:** A clear description in English.
      3. **Category:** Choose the most relevant category from: ${categoryNames}
      4. **Type:** 'expense' or 'income'.
      5. **Date:** Parse any date mentioned relative to today (${todayISO}). If no date mentioned, use today.
      
      Return ONLY a valid JSON object:
      {
        "amount": number,
        "description": "string",
        "category": "string",
        "type": "expense" or "income",
        "date": "ISO date string"
      }
    `;

    const requestBody = {
      contents: [
        {
          parts: [
            { text: prompt },
            { inlineData: { mimeType: "audio/wav", data: base64Audio } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        topK: 32,
        topP: 1,
        maxOutputTokens: 2048,
      },
    };

    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Gemini API Error (Audio):", errorText);
      throw new Error(`API request failed: ${errorText}`);
    }

    const data = await response.json();

    if (
      !data.candidates ||
      !data.candidates[0] ||
      !data.candidates[0].content
    ) {
      console.error("❌ Unexpected Gemini response:", data);
      return null;
    }

    const jsonText = data.candidates[0].content.parts[0].text;
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("❌ No JSON found in response");
      return null;
    }

    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error("❌ Error processing audio with Gemini:", error);
    return null;
  }
};

export const parseTextToTransaction = async (text, categories) => {
  if (
    !API_KEY ||
    API_KEY === "YOUR_GEMINI_API_KEY_HERE" ||
    API_KEY === undefined ||
    API_KEY === "undefined"
  ) {
    console.error("Gemini API Key not configured");
    return null;
  }

  const API_URL = `${API_BASE_URL}gemini-2.5-flash:generateContent?key=${API_KEY}`;
  const categoryNames = categories.map((c) => c.name).join(", "); // Get current date for relative date calculations
  const today = new Date();
  const todayISO = today.toISOString();
  const todayFormatted = today.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const prompt = `
    Parse this transaction description into structured data: "${text}"
    
    IMPORTANT CONTEXT: Today is ${todayFormatted} (${todayISO})
    
    You are a smart multilingual financial calculator and date parser. Analyze the text (which may be in Tamil, English, or Hindi) and:
    1. **Amount:** Calculate the final amount that affects the user's finances
       - For insurance claims: subtract claimed amount from total cost
       - For partial payments: calculate the user's portion
       - For percentages: perform the math (e.g., "50% of 1000" = 500)
       - Convert currency words to numbers in any language:
         * Tamil: ஆயிரம் (1000), லட்சம் (100,000), கோடி (10,000,000)
         * English: thousand, lakh, crore
         * Hindi: हज़ार, लाख, करोड़
       - Always return the net amount the user paid/received
    
    2. **Description:** Create a clear, concise description of what happened (in English)
    
    3. **Category:** Choose the most relevant category from: ${categoryNames}
       - Select the category that best matches the transaction type
    
    4. **Type:** Determine transaction type:
       - 'expense' for: spending, losses, accidents, paying bills, buying items
       - 'income' for: receiving money, salary, insurance payouts, refunds, finding money
    
    5. **Date:** Parse any date/time references in the text using TODAY as ${todayFormatted}:
       - "yesterday" → subtract 1 day from today: ${new Date(
         today.getTime() - 24 * 60 * 60 * 1000
       ).toISOString()}
       - "day before yesterday" → subtract 2 days from today: ${new Date(
         today.getTime() - 2 * 24 * 60 * 60 * 1000
       ).toISOString()}
       - "2 days ago" → subtract 2 days from today
       - "3 days ago" → subtract 3 days from today
       - "last week" → subtract 7 days from today
       - "last Monday" → find the most recent Monday before today
       - Tamil: "நேற்று" (yesterday), "கடந்த வாரம்" (last week), "முந்தைய நாள்" (previous day)
       - Hindi: "कल" (yesterday), "पिछले सप्ताह" (last week)
       - If no date mentioned, use today's date: ${todayISO}
       - Return date in ISO format (YYYY-MM-DDTHH:mm:ss.sssZ)
       - Never return future dates - if detected, use today instead
       - ALWAYS calculate relative to the provided TODAY date
    
    Return ONLY a valid JSON object:
    {
      "amount": number (final calculated amount),
      "description": "string (clear description with calculation details)", 
      "category": "string",
      "type": "expense" or "income",
      "date": "ISO date string (when transaction occurred)"
    }
  `;

  const requestBody = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.1,
      topK: 32,
      topP: 1,
      maxOutputTokens: 2048,
    },
  };

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Gemini API Error:", errorText);
      throw new Error(
        `API request failed with status ${response.status}: ${errorText}`
      );
    }

    const data = await response.json();

    if (
      !data.candidates ||
      !data.candidates[0] ||
      !data.candidates[0].content
    ) {
      console.error("❌ Unexpected Gemini response structure:", data);
      return null;
    }

    const jsonText = data.candidates[0].content.parts[0].text;
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("❌ No JSON found in response");
      return null;
    }

    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error("❌ Error parsing text with Gemini:", error);
    return null;
  }
};

// ============================================
// SMART PRE-PROCESSING HELPER FUNCTIONS
// ============================================

/**
 * Detect the intent/topic of the user's query
 * Returns relevant keywords for filtering transactions
 */
const detectQueryIntent = (query) => {
  const lowerQuery = query.toLowerCase();
  
  // Category keywords (English + Tamil + Tanglish)
  const categoryKeywords = {
    food: ['food', 'eat', 'restaurant', 'lunch', 'dinner', 'breakfast', 'coffee', 'snack', 'உணவு', 'சாப்பாடு', 'காபி'],
    transport: ['transport', 'travel', 'fuel', 'petrol', 'gas', 'uber', 'taxi', 'bus', 'train', 'பயணம்', 'பெட்ரோல்'],
    shopping: ['shopping', 'buy', 'purchase', 'amazon', 'flipkart', 'clothes', 'ஷாப்பிங்'],
    health: ['health', 'medical', 'doctor', 'hospital', 'medicine', 'pharmacy', 'மருத்துவம்'],
    entertainment: ['entertainment', 'movie', 'netflix', 'game', 'fun', 'party', 'பொழுதுபோக்கு'],
    bills: ['bill', 'electricity', 'water', 'internet', 'phone', 'rent', 'utility', 'பில்'],
    salary: ['salary', 'income', 'earning', 'wages', 'bonus', 'சம்பளம்', 'வருமானம்'],
  };

  // Time period keywords
  const timeKeywords = {
    today: ['today', 'இன்று', 'இன்னைக்கு'],
    yesterday: ['yesterday', 'நேற்று'],
    thisWeek: ['this week', 'இந்த வாரம்', 'week'],
    lastWeek: ['last week', 'கடந்த வாரம்'],
    thisMonth: ['this month', 'இந்த மாதம்', 'month', 'மாதம்'],
    lastMonth: ['last month', 'கடந்த மாதம்', 'previous month'],
  };

  // Query type detection
  const queryTypes = {
    comparison: ['compare', 'vs', 'versus', 'difference', 'ஒப்பீடு'],
    trend: ['trend', 'pattern', 'over time', 'போக்கு'],
    top: ['top', 'highest', 'biggest', 'most', 'maximum', 'அதிகம்'],
    total: ['total', 'sum', 'overall', 'மொத்தம்', 'how much', 'எவ்வளவு'],
    average: ['average', 'avg', 'mean', 'சராசரி'],
    advice: ['advice', 'tip', 'suggest', 'should', 'help', 'save', 'reduce', 'ஆலோசனை'],
  };

  const result = {
    categories: [],
    timePeriod: 'thisMonth', // default
    queryType: 'total', // default
  };

  // Detect categories
  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some(kw => lowerQuery.includes(kw))) {
      result.categories.push(category);
    }
  }

  // Detect time period
  for (const [period, keywords] of Object.entries(timeKeywords)) {
    if (keywords.some(kw => lowerQuery.includes(kw))) {
      result.timePeriod = period;
      break;
    }
  }

  // Detect query type
  for (const [type, keywords] of Object.entries(queryTypes)) {
    if (keywords.some(kw => lowerQuery.includes(kw))) {
      result.queryType = type;
      break;
    }
  }

  return result;
};

/**
 * Get date range based on time period
 */
const getDateRange = (timePeriod) => {
  const now = new Date();
  const ranges = {
    today: {
      start: new Date(now.setHours(0, 0, 0, 0)),
      end: new Date(),
    },
    yesterday: {
      start: new Date(new Date().setDate(now.getDate() - 1)),
      end: new Date(new Date().setDate(now.getDate() - 1)),
    },
    thisWeek: {
      start: new Date(new Date().setDate(now.getDate() - now.getDay())),
      end: new Date(),
    },
    lastWeek: {
      start: new Date(new Date().setDate(now.getDate() - now.getDay() - 7)),
      end: new Date(new Date().setDate(now.getDate() - now.getDay() - 1)),
    },
    thisMonth: {
      start: new Date(now.getFullYear(), now.getMonth(), 1),
      end: new Date(),
    },
    lastMonth: {
      start: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      end: new Date(now.getFullYear(), now.getMonth(), 0),
    },
  };
  return ranges[timePeriod] || ranges.thisMonth;
};

/**
 * Generate compact financial summary from transactions
 * This dramatically reduces token usage
 */
const generateSmartSummary = (transactions, intent) => {
  const { categories: targetCategories, timePeriod } = intent;
  const dateRange = getDateRange(timePeriod);
  
  // Filter transactions by date range
  const filteredByDate = transactions.filter(t => {
    const txDate = new Date(t.transaction_date);
    return txDate >= dateRange.start && txDate <= dateRange.end;
  });

  // Further filter by category if specific categories detected
  let relevantTransactions = filteredByDate;
  if (targetCategories.length > 0) {
    relevantTransactions = filteredByDate.filter(t => {
      const catName = (t.categories?.name || '').toLowerCase();
      return targetCategories.some(tc => catName.includes(tc));
    });
  }

  // Calculate summaries
  const summary = {
    period: timePeriod,
    periodLabel: timePeriod.replace(/([A-Z])/g, ' $1').trim(),
    totalTransactions: relevantTransactions.length,
    
    // Expense summary
    expenses: {
      total: 0,
      count: 0,
      byCategory: {},
      top3: [],
    },
    
    // Income summary
    income: {
      total: 0,
      count: 0,
      byCategory: {},
    },
    
    // Net balance
    netBalance: 0,
  };

  // Process transactions
  relevantTransactions.forEach(t => {
    const amount = Number(t.amount) || 0;
    const category = t.categories?.name || 'Other';
    
    if (t.type === 'expense') {
      summary.expenses.total += amount;
      summary.expenses.count++;
      summary.expenses.byCategory[category] = (summary.expenses.byCategory[category] || 0) + amount;
    } else if (t.type === 'income') {
      summary.income.total += amount;
      summary.income.count++;
      summary.income.byCategory[category] = (summary.income.byCategory[category] || 0) + amount;
    }
  });

  // Calculate net balance
  summary.netBalance = summary.income.total - summary.expenses.total;

  // Get top 3 expense categories
  summary.expenses.top3 = Object.entries(summary.expenses.byCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([cat, amt]) => ({ category: cat, amount: amt }));

  // Get top 5 individual expenses (for context)
  summary.expenses.topItems = relevantTransactions
    .filter(t => t.type === 'expense')
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 5)
    .map(t => ({
      description: t.description?.substring(0, 30) || 'Unknown',
      amount: Number(t.amount),
      category: t.categories?.name || 'Other',
    }));

  // Calculate daily average
  const daysDiff = Math.max(1, Math.ceil((dateRange.end - dateRange.start) / (1000 * 60 * 60 * 24)));
  summary.expenses.dailyAverage = Math.round(summary.expenses.total / daysDiff);

  return summary;
};

/**
 * Convert summary to compact text format for AI prompt
 */
const formatSummaryForPrompt = (summary, intent) => {
  const lines = [];
  
  lines.push(`📊 Financial Summary (${summary.periodLabel}):`);
  lines.push(`- Total Expenses: ₹${summary.expenses.total.toLocaleString('en-IN')}`);
  lines.push(`- Total Income: ₹${summary.income.total.toLocaleString('en-IN')}`);
  lines.push(`- Net Balance: ₹${summary.netBalance.toLocaleString('en-IN')}`);
  lines.push(`- Daily Average Spending: ₹${summary.expenses.dailyAverage.toLocaleString('en-IN')}`);
  
  if (summary.expenses.top3.length > 0) {
    lines.push(`\nTop Spending Categories:`);
    summary.expenses.top3.forEach((item, i) => {
      lines.push(`${i + 1}. ${item.category}: ₹${item.amount.toLocaleString('en-IN')}`);
    });
  }

  if (summary.expenses.topItems && summary.expenses.topItems.length > 0) {
    lines.push(`\nRecent Large Expenses:`);
    summary.expenses.topItems.slice(0, 3).forEach((item, i) => {
      lines.push(`${i + 1}. ${item.description} (${item.category}): ₹${item.amount.toLocaleString('en-IN')}`);
    });
  }

  if (Object.keys(summary.income.byCategory).length > 0) {
    lines.push(`\nIncome Sources:`);
    Object.entries(summary.income.byCategory).forEach(([cat, amt]) => {
      lines.push(`- ${cat}: ₹${amt.toLocaleString('en-IN')}`);
    });
  }

  return lines.join('\n');
};

export const askGemini = async (userMessage, transactions) => {
  if (
    !API_KEY ||
    API_KEY === "YOUR_GEMINI_API_KEY_HERE" ||
    API_KEY === undefined ||
    API_KEY === "undefined"
  ) {
    return {
      text: "I'm sorry, but I'm not properly configured right now. Please check your API settings.",
      tokens: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
    };
  }

  const API_URL = `${API_BASE_URL}gemini-2.5-flash:generateContent?key=${API_KEY}`;

  // SMART PRE-PROCESSING: Detect intent and generate compact summary
  const queryIntent = detectQueryIntent(userMessage);
  const financialSummary = generateSmartSummary(transactions, queryIntent);
  const compactContext = formatSummaryForPrompt(financialSummary, queryIntent);

  // Shortened, focused prompt (reduced from ~2000 chars to ~800 chars)
  const prompt = `You are FinLead, a friendly financial assistant.

User Query: "${userMessage}"

${compactContext}

RULES:
1. Match user's language exactly (Tamil/English/Tanglish)
2. Be concise and helpful
3. Use specific numbers from the data above
4. No markdown formatting (no *, #, etc.)
5. Use simple numbering (1, 2, 3) for lists
6. Keep response under 200 words
7. End with a brief encouraging note

Tamil greeting: "வணக்கம்!" | English greeting: "Hello!"`;

  const requestBody = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 1024, // Reduced since responses are now more focused
    },
    // Safety settings to reduce blocking
    safetySettings: [
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_ONLY_HIGH"
      },
      {
        category: "HARM_CATEGORY_HATE_SPEECH",
        threshold: "BLOCK_ONLY_HIGH"
      },
      {
        category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
        threshold: "BLOCK_ONLY_HIGH"
      },
      {
        category: "HARM_CATEGORY_DANGEROUS_CONTENT",
        threshold: "BLOCK_ONLY_HIGH"
      }
    ]
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Gemini API Error:", errorText);
      return {
        text: "I'm having trouble connecting right now. Please try again in a moment.",
        tokens: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      };
    }

    const data = await response.json();

    // Check for blocked responses
    if (data.promptFeedback?.blockReason) {
      console.error("❌ Response blocked:", data.promptFeedback.blockReason);
      return {
        text: "I couldn't process that request. Please try rephrasing your question.",
        tokens: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      };
    }

    if (
      !data.candidates ||
      !data.candidates[0] ||
      !data.candidates[0].content
    ) {
      console.error("❌ Unexpected Gemini response structure:", data);
      
      // Check if there's a finish reason that indicates an issue
      if (data.candidates?.[0]?.finishReason === "SAFETY") {
        return {
          text: "I couldn't respond to that due to safety filters. Please try a different question.",
          tokens: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
        };
      }
      
      return {
        text: "I received an incomplete response. Please try asking again.",
        tokens: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      };
    }

    const responseText = data.candidates[0].content.parts[0].text;
    
    // Check if response was cut off (finishReason !== "STOP")
    if (data.candidates[0].finishReason && data.candidates[0].finishReason !== "STOP") {
      console.warn("⚠️ Response may be incomplete, finishReason:", data.candidates[0].finishReason);
    }
    
    // Extract token usage from response
    const tokenUsage = {
      inputTokens: data.usageMetadata?.promptTokenCount || estimateTokens(prompt),
      outputTokens: data.usageMetadata?.candidatesTokenCount || estimateTokens(responseText),
      totalTokens: data.usageMetadata?.totalTokenCount || (estimateTokens(prompt) + estimateTokens(responseText)),
    };
    
    // Return object with text and token info
    return {
      text: responseText,
      tokens: tokenUsage,
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      console.error("❌ Request timed out");
      return {
        text: "The request took too long. Please check your connection and try again.",
        tokens: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      };
    }
    console.error("❌ Error getting AI response:", error);
    return {
      text: "I encountered an error while processing your request. Please try again.",
      tokens: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
    };
  }
};

/**
 * Estimate token count (rough approximation: ~4 chars per token)
 * Used as fallback if API doesn't return usage metadata
 */
const estimateTokens = (text) => {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
};

const convertAudioToBase64 = async (audioUri) => {
  try {
    // Using legacy API from expo-file-system/legacy for compatibility
    const base64Data = await FileSystem.readAsStringAsync(audioUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return base64Data;
  } catch (error) {
    console.error("❌ Error converting audio to base64:", error);
    console.error("Audio URI:", audioUri);

    // Try alternative approach for debugging
    try {
      const fileInfo = await FileSystem.getInfoAsync(audioUri);
      console.log("File info:", fileInfo);
    } catch (infoError) {
      console.error("Could not get file info:", infoError);
    }

    return null;
  }
};

const transcribeAudioWithGoogle = async (
  base64Audio,
  languageCode = "en-US"
) => {
  if (
    !SPEECH_API_KEY ||
    SPEECH_API_KEY === undefined ||
    SPEECH_API_KEY === "undefined"
  ) {
    console.log(
      "⚠️ Google Speech API key not configured, using fallback method"
    );
    return await transcribeWithAlternativeMethod(base64Audio);
  }

  try {
    const GOOGLE_SPEECH_API_URL =
      "https://speech.googleapis.com/v1/speech:recognize";
    const requestBody = {
      config: {
        encoding: "WEBM_OPUS",
        sampleRateHertz: 48000,
        languageCode: languageCode,
        alternativeLanguageCodes: ["ta-IN", "en-US", "hi-IN"], // Tamil, English, Hindi
        enableAutomaticPunctuation: true,
        enableWordTimeOffsets: false,
        model: "latest_long", // Better for mixed languages
      },
      audio: {
        content: base64Audio,
      },
    };

    const response = await fetch(
      `${GOOGLE_SPEECH_API_URL}?key=${SPEECH_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      console.log(`❌ Google Speech API failed:`, response.status, errorData);
      return await transcribeWithAlternativeMethod(base64Audio);
    }

    const data = await response.json();
    if (data.results && data.results[0]?.alternatives[0]) {
      return data.results[0].alternatives[0].transcript;
    }
    return await transcribeWithAlternativeMethod(base64Audio);
  } catch (error) {
    console.error("❌ Error with Google Speech API:", error);
    return await transcribeWithAlternativeMethod(base64Audio);
  }
};

const transcribeWithAlternativeMethod = async (base64Audio) => {
  // Fallback for testing when Google Speech API fails or is not configured
  const sampleTransactions = [
    "I spent 25 dollars at Starbucks",
    "My car crashed worth ten lakhs with 50% insurance claim",
    "I bought a laptop for 80000 with 20% discount",
  ];
  const randomTransaction =
    sampleTransactions[Math.floor(Math.random() * sampleTransactions.length)];
  return randomTransaction;
};

// Translation function
export const translateText = async (text, targetLanguage) => {
  if (!API_KEY || API_KEY === undefined || API_KEY === "undefined") {
    throw new Error("Gemini API Key not configured for translation");
  }

  try {
    const prompt = `
    You are a precise translator. Translate the following text to ${
      targetLanguage === "tamil" ? "Tamil" : "English"
    }.
    
    TRANSLATION RULES:
    1. If target language is Tamil:
       - Translate English text to pure Tamil
       - Keep financial terms accurate (₹ symbol remains)
       - Maintain the same tone and meaning
       - Use proper Tamil script only
    
    2. If target language is English:
       - Translate Tamil text to clear English
       - Keep financial terms accurate (₹ symbol remains)
       - Maintain the same tone and meaning
       - Use proper English only
    
    3. Preserve:
       - Numbers and amounts exactly
       - Currency symbols (₹)
       - Names and proper nouns
       - Structure and formatting
    
    4. DO NOT include any explanations, just return the translated text
    5. DO NOT use asterisks, markdown, or special formatting
    6. Keep the same friendly, conversational tone
    
    Text to translate: "${text}"
    
    Return ONLY the translated text:
    `;

    const response = await fetch(
      `${API_BASE_URL}gemini-2.5-flash:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await response.json();

    // Check if we got a valid response with translated text
    const translatedText =
      data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (translatedText && translatedText.length > 0) {
      // Translation succeeded, return the text
      return translatedText;
    }

    // If no translation received, check if it's a server error but log it
    if (!response.ok) {
      console.warn(
        `Translation API warning: ${response.status}, but attempting anyway`
      );
    }

    // If we reach here, the translation truly failed
    throw new Error("No translation received from API");
  } catch (error) {
    console.error("Translation error:", error);

    // Only throw the error if it's not a network/server error
    if (
      error.message.includes("Translation API error: 503") ||
      error.message.includes("Translation API error: 500")
    ) {
      // For server errors, try to fail gracefully
      console.warn(
        "Server temporarily unavailable, but translation may have worked"
      );
      throw new Error("Server temporarily busy. Translation may still work.");
    }

    throw new Error("Translation failed. Please try again.");
  }
};
