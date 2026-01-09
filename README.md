# 💰 FinLead - AI-Powered Personal Finance Management App

<p align="center">
  <img src="App Report Docs/Images/FinLEad-AI-Integeration.png" alt="FinLead Logo" width="600"/>
</p>

> **An intelligent, multi-modal personal finance application that revolutionizes expense tracking through voice recognition, receipt scanning, and adaptive user interfaces.**

[![React Native](https://img.shields.io/badge/React%20Native-0.81.4-blue?logo=react)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-54.0.12-black?logo=expo)](https://expo.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green?logo=supabase)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-AI-orange?logo=google)](https://ai.google.dev/)
[![Platform](https://img.shields.io/badge/Platform-Android-brightgreen?logo=android)](https://www.android.com/)

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Technology Stack](#-technology-stack)
- [Installation](#-installation)
- [Project Structure](#-project-structure)
- [Core Modules](#-core-modules)
- [Screenshots](#-screenshots)
- [API Integration](#-api-integration)
- [Database Schema](#-database-schema)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🌟 Overview

**FinLead** is a comprehensive personal finance management application that addresses critical challenges in financial tracking by seamlessly integrating three distinct transaction entry methods into a unified platform powered by **Google Gemini AI**.

### The Problem We Solve

| Challenge | Traditional Apps | FinLead Solution |
|-----------|-----------------|------------------|
| Manual Entry | 3-5 min per transaction | Voice/OCR under 30 seconds |
| Language Barrier | English only | English, Tamil, Hindi, Tanglish |
| Receipt Scanning | ~70% accuracy | High accuracy with Gemini Vision |
| User Expertise | One-size-fits-all | Adaptive Dual Mode System |
| Financial Guidance | Static reports | AI-powered personalized insights |

---

## 🚀 Key Features

### 1. 🎯 3-in-1 Multi-Modal Input System

<p align="center">
  <img src="App Report Docs/Images/3-in-1 Multi-Modal Input System Architecture.png" alt="Multi-Modal Input" width="700"/>
</p>

| Input Method | Description |
|--------------|-------------|
| **📝 Manual Entry** | Traditional form-based input with smart category selection |
| **🎤 Voice Recognition** | Natural language processing in English, Tamil, Hindi, Tanglish |
| **📷 OCR Receipt Scanning** | Gemini Vision AI extracts merchant, amount, date, items |

### 2. 🔄 Adaptive Dual Mode System

<p align="center">
  <img src="App Report Docs/Images/Dual-Mode.png" alt="Dual Mode System" width="600"/>
</p>

#### Normal Mode (Beginner-Friendly)
- ✅ Simple transaction tracking
- ✅ Basic dashboard with income/expense overview
- ✅ Recent transactions list
- ✅ Category-wise spending visualization
- ✅ Basic voice input

#### Pro Mode (Advanced Financial Management)
- ✅ All Normal Mode features
- ✅ Category-wise budget management with alerts (70%, 90%, 100%)
- ✅ Financial goal tracking with automated fund distribution
- ✅ FinChat AI Assistant with unlimited conversations
- ✅ Month-end analysis reports
- ✅ Previous month comparisons
- ✅ Advanced export options (PDF/CSV)
- ✅ Unlimited voice & OCR features

### 3. 🤖 FinChat AI Assistant

Powered by **Google Gemini 2.0 Flash**, FinChat provides:
- Conversational financial advisory
- Transaction history analysis
- Personalized budget recommendations
- Spending pattern insights
- Multi-language support (English, Tamil, Hindi)
- Text-to-speech responses

### 4. 📊 Smart Budget & Goal Management

- **Category-wise Budgets**: Set spending limits per category
- **Real-time Alerts**: Notifications at 70%, 90%, 100% thresholds
- **Financial Goals**: Create savings goals with target amounts and deadlines
- **Automated Distribution**: Priority-based fund allocation to goals
- **Progress Tracking**: Visual progress indicators and analytics

### 5. 📈 Analytics & Reporting

- Interactive pie charts and bar graphs
- Monthly spending trends
- Category breakdown analysis
- Month-end comprehensive reports
- Export to PDF/CSV with email sharing

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     PRESENTATION LAYER                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐ │
│  │   Auth      │  │  Dashboard  │  │ Transactions│  │   FinChat   │ │
│  │   Module    │  │   Module    │  │   Module    │  │   Module    │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘ │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐ │
│  │   Budget    │  │    Goals    │  │  Analytics  │  │  Settings   │ │
│  │   Module    │  │   Module    │  │   Module    │  │   Module    │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────────────┐
│                     3-IN-1 INPUT SYSTEM                              │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────┐  │
│  │  Manual Input   │  │  Voice Input    │  │  OCR Receipt Scan   │  │
│  │  (Form-based)   │  │  (Gemini NLP)   │  │  (Gemini Vision)    │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────────────┐
│                     APPLICATION LAYER                                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐   │
│  │  Auth    │ │Transaction│ │  Budget  │ │   Goal   │ │Analytics │   │
│  │ Service  │ │  Service  │ │ Service  │ │ Service  │ │ Service  │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────────────┐
│                        DATA LAYER                                    │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                    SUPABASE (PostgreSQL)                       │  │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │  │
│  │  │Profiles │ │Categories│ │Trans-   │ │ Budgets │ │  Goals  │  │  │
│  │  │         │ │         │ │actions  │ │         │ │         │  │  │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘  │  │
│  └───────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────────────┐
│                     EXTERNAL SERVICES                                │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────┐  │
│  │  Google Gemini  │  │  Supabase Auth  │  │   Expo Services     │  │
│  │  (AI/NLP/Vision)│  │  (JWT/Sessions) │  │  (Camera/Audio/FS)  │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🛠 Technology Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React Native | 0.81.4 | Cross-platform mobile framework |
| Expo | 54.0.12 | Development platform & native APIs |
| React Navigation | 7.x | Navigation management |
| React Context API | - | State management |
| React Native Gifted Charts | 1.4.63 | Data visualization |

### Backend & Database
| Technology | Purpose |
|------------|---------|
| Supabase | Backend-as-a-Service |
| PostgreSQL | Relational database |
| Supabase Auth | Authentication & JWT |
| Supabase Realtime | Real-time data sync |

### AI & ML Services
| Service | Purpose |
|---------|---------|
| Google Gemini 2.0 Flash | AI processing, NLP, Vision |
| Gemini Vision AI | Receipt OCR scanning |
| Natural Language Processing | Voice command parsing |

### Native Modules (Expo)
| Module | Purpose |
|--------|---------|
| expo-camera | Receipt capture |
| expo-av | Voice recording |
| expo-speech | Text-to-speech |
| expo-file-system | File management |
| expo-image-picker | Image selection |
| expo-print | PDF generation |
| expo-sharing | Export sharing |

---

## 📥 Installation

### Prerequisites

- **Node.js** v16 or higher
- **npm** or **yarn**
- **Expo CLI** (`npm install -g @expo/cli`)
- **Android Studio** (for Android development)
- **Git**

### Step-by-Step Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   
   Create a `.env` file in the root directory:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key
   ```

   **Get your API keys:**
   - **Supabase**: [supabase.com](https://supabase.com) → Create project → Settings → API
   - **Gemini API**: [Google AI Studio](https://makersuite.google.com/app/apikey)

3. **Start the development server**
   ```bash
   npm start
   # or
   expo start --clear
   ```

4. **Run on Android**
   ```bash
   npm run android
   # or
   expo run:android
   ```

---

## 📁 Project Structure

```
Finmate/
├── App.js                      # Main application entry
├── app.json                    # Expo configuration
├── package.json                # Dependencies
├── .env                        # Environment variables
│
├── src/
│   ├── api/
│   │   ├── gemini.js          # Google Gemini AI integration
│   │   └── supabase.js        # Supabase client configuration
│   │
│   ├── components/
│   │   ├── common/            # Reusable UI components
│   │   ├── layout/            # Layout components
│   │   └── transactions/      # Transaction-specific components
│   │
│   ├── config/
│   │   ├── environment.js     # Environment configuration
│   │   └── supabase.js        # Supabase setup
│   │
│   ├── constants/
│   │   ├── colors.js          # Color palette
│   │   └── theme.js           # Theme configuration
│   │
│   ├── contexts/
│   │   ├── AuthContext.js     # Authentication state
│   │   ├── ProfileContext.js  # User profile state
│   │   └── ThemeContext.js    # Theme state
│   │
│   ├── hooks/
│   │   ├── useAuth.js         # Authentication hook
│   │   ├── useBudgets.js      # Budget management hook
│   │   ├── useCategories.js   # Categories hook
│   │   ├── useGoals.js        # Goals management hook
│   │   ├── useInsights.js     # AI insights hook
│   │   ├── useProfile.js      # Profile hook
│   │   └── useTransactions.js # Transactions hook
│   │
│   ├── navigation/
│   │   ├── AppNavigator.js    # Main app navigation
│   │   └── AuthNavigator.js   # Auth flow navigation
│   │
│   ├── screens/
│   │   ├── auth/              # Login, Register, Forgot Password
│   │   ├── main/
│   │   │   ├── DashboardScreen.js
│   │   │   ├── TransactionsScreen.js
│   │   │   ├── AddTransactionScreen.js
│   │   │   ├── VoiceInputScreen.js
│   │   │   ├── CameraInputScreen.js
│   │   │   ├── ChatScreen.js          # FinChat AI
│   │   │   ├── BudgetsScreen.js
│   │   │   ├── GoalsScreen.js
│   │   │   ├── GoalDistributionScreen.js
│   │   │   ├── SettingsScreen.js
│   │   │   └── ...
│   │   ├── ModeSelectionScreen.js
│   │   ├── OnboardingScreen.js
│   │   ├── ProModeSetupScreen.js
│   │   └── SplashScreen.js
│   │
│   ├── services/
│   │   ├── authService.js
│   │   ├── BudgetService.js
│   │   ├── AutomatedTransferService.js
│   │   ├── MonthEndService.js
│   │   ├── NotificationService.js
│   │   ├── PDFReportService.js
│   │   └── ReportService.js
│   │
│   └── utils/
│       ├── animations.js
│       ├── AudioRecordingManager.js
│       ├── helpers.js
│       └── navigationUtils.js
│
├── database/
│   ├── my_db.sql              # Database schema
│   └── supabase_commands.sql  # Supabase setup commands
│
├── android/                    # Android native code
├── assets/                     # Images, fonts, icons
├── web/                        # Web-specific files
│
└── App Report Docs/
    ├── Files/                  # Documentation files
    └── Images/                 # Architecture diagrams
```

---

## 🧩 Core Modules

### Authentication Module
- Email/password registration and login
- Password recovery with email verification
- Session management with Supabase Auth
- Profile management

### Transaction Module
- CRUD operations for transactions
- Real-time transaction list with grouping
- Advanced filtering (date, category, type, amount)
- Search functionality
- Swipe-to-delete

### Voice Input Module
- Voice recording with Expo AV
- Multi-language processing (English, Tamil, Hindi, Tanglish)
- Natural language parsing with Gemini AI
- Entity extraction (amount, category, date, type)
- Voice waveform animation

### OCR Receipt Module
- Camera capture with Expo Camera
- Gemini Vision AI processing
- Intelligent data extraction
- Multi-format receipt support
- Auto-categorization

### Budget Module (Pro Mode)
- Category-specific budgets
- Spending limit monitoring
- Visual alerts at thresholds
- Budget analytics

### Goal Module (Pro Mode)
- Multiple financial goals
- Priority-based allocation
- Automated fund distribution
- Achievement tracking

### FinChat AI Module (Pro Mode)
- Conversational AI interface
- Transaction history analysis
- Personalized recommendations
- Multi-language support
- Text-to-speech responses

---

## 📱 Screenshots

*App screenshots showcasing the main features*

<p align="center">
  <img src="App Report Docs/App-Images/banner-7.png" alt="FinLead Banner" width="100%"/>
</p>

### App Screens

| Splash Screen | Dashboard | Budget Management |
|---------------|-----------|-------------------|
| <img src="App Report Docs/App-Images/splash-page.jpg" alt="Splash" width="200"/> | <img src="App Report Docs/App-Images/dashboard-page.jpg" alt="Dashboard" width="200"/> | <img src="App Report Docs/App-Images/budget-page.jpg" alt="Budget" width="200"/> |

| Voice Input | Receipt Scanning | Goals Tracking |
|-------------|------------------|----------------|
| <img src="App Report Docs/App-Images/voice-page.jpg" alt="Voice Input" width="200"/> | <img src="App Report Docs/App-Images/scanning-page.jpg" alt="Receipt Scan" width="200"/> | <img src="App Report Docs/App-Images/goals-page.jpg" alt="Goals" width="200"/> |

| FinChat AI Assistant |
|----------------------|
| <img src="App Report Docs/App-Images/chat-page.jpg" alt="FinChat AI" width="200"/> |

---

## 🔌 API Integration

### Google Gemini AI

```javascript
// Voice Processing Example
const processVoiceInput = async (audioText) => {
  const prompt = `Extract transaction details from: "${audioText}"
    Return JSON: { amount, category, type, date, description }`;
  
  const response = await gemini.generateContent(prompt);
  return JSON.parse(response.text());
};

// Receipt OCR Example
const scanReceipt = async (imageBase64) => {
  const response = await gemini.generateContent([
    { inlineData: { mimeType: "image/jpeg", data: imageBase64 } },
    "Extract merchant, amount, date, and items from this receipt."
  ]);
  return response;
};
```

### Supabase Integration

```javascript
// Transaction Operations
const { data, error } = await supabase
  .from('transactions')
  .insert({ user_id, amount, category_id, type, date, description });

// Real-time Subscription
supabase
  .channel('transactions')
  .on('postgres_changes', { event: '*', schema: 'public' }, handleChange)
  .subscribe();
```

---

## 🗄 Database Schema

### Core Tables

| Table | Description |
|-------|-------------|
| `profiles` | User authentication and preferences |
| `categories` | Transaction categories (default + custom) |
| `transactions` | All financial transactions |
| `budgets` | Category-wise budget limits |
| `financial_goals` | User savings goals |
| `goal_distributions` | Automated fund allocation config |
| `goal_tracking` | Goal contribution history |
| `ai_insights` | AI-generated recommendations |
| `automated_transfers` | Scheduled transfer records |
| `budget_alerts` | Budget notification history |

---

## 🚀 Deployment

### Android Distribution

FinLead is available for Android devices.

### Build Commands

```bash
# Development build
npm start

# Production APK build
eas build --platform android --profile production

# Preview build
eas build --platform android --profile preview
```

---

## 📄 License

This project is licensed under the **0BSD License** - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

- **Rajesh** - *Developer*

---

## 🙏 Acknowledgments

- [Google Gemini AI](https://ai.google.dev/) for powering AI features
- [Supabase](https://supabase.com/) for backend infrastructure
- [Expo](https://expo.dev/) for development framework
- [React Native](https://reactnative.dev/) for mobile development

---

<p align="center">
  Made with ❤️ for better financial management
</p>
