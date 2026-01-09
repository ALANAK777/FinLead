# 5. IMPLEMENTATION

This document outlines the technical implementation details of the FinMate application, covering the technology stack and the core modules.

## 5.1 Technology Stack

### 5.1.1 Frontend Technologies

The frontend of FinMate is a mobile application built using the following technologies:

- **Framework:** React Native (version 0.73.6) with Expo SDK 50.
- **Language:** JavaScript (ES6+).
- **Navigation:** React Navigation (`@react-navigation/native`, `@react-navigation/stack`, `@react-navigation/bottom-tabs`) for screen transitions and navigation structure.
- **State Management:** React Context API is used for managing global state for authentication (`AuthContext`), user profiles (`ProfileContext`), and themes (`ThemeContext`). Custom hooks like `useAuth`, `useProfile`, etc., provide access to the state.
- **UI Components:**
  - Core React Native components.
  - `react-native-vector-icons` for icons.
  - `expo-linear-gradient` for gradient backgrounds.
  - `expo-blur` for blur effects.
  - `react-native-chart-kit` and `react-native-gifted-charts` for data visualization.
  - `react-native-modal` for modal dialogs.
- **Animations:** React Native's `Animated` API is used for creating animations throughout the app.

### 5.1.2 Backend Services (API’S) and Database

The backend infrastructure is powered by **Supabase**, a Backend-as-a-Service (BaaS) platform that provides a suite of tools for building applications.

- **Database:** A PostgreSQL database hosted on Supabase is used for storing all application data, including user profiles, transactions, budgets, goals, and categories.
- **Authentication:** Supabase Auth is used for user authentication, supporting email/password and social logins. It handles user sign-up, sign-in, and session management.
- **Storage:** Supabase Storage is used for storing user-generated content, such as avatar images.
- **API:** The Supabase client library (`@supabase/supabase-js`) is used in the frontend to interact with the database and other Supabase services via its auto-generated RESTful API.

### 5.1.3 AI/ML Integration Services

The AI and Machine Learning capabilities are provided by **Google's Generative AI services (Gemini)**.

- **AI Model:** The `gemini-pro` model is used for various NLP and image processing tasks.
- **Services:**
  - **Google Generative AI API:** Used for parsing text and images to extract transaction data, and for the conversational AI assistant.
  - **Google Speech-to-Text API:** Used for transcribing voice recordings into text before processing.
- **API Wrapper:** A custom API wrapper in `src/api/gemini.js` handles all interactions with the Gemini API, including formatting prompts and parsing responses.

## 5.2 Module Implementation

### 5.2.1 Dual Mode System

The application features a dual-mode system ("Normal" and "Pro") to cater to different user needs.

- **Implementation:**
  - The `ModeSelectionScreen.js` allows users to choose their preferred mode upon initial setup.
  - The user's selected mode is stored in their profile in the Supabase database.
  - The `useModeSwitch.js` hook manages the logic for switching between modes.
  - The `autoModeSwitchService.js` handles scheduled mode switches (e.g., at the beginning of a month).
- **Functionality:**
  - **Normal Mode:** Provides simple expense tracking with AI-powered features.
  - **Pro Mode:** Offers advanced features like budgeting, savings goals, and automated fund transfers.

### 5.2.2 Voice Based Transaction Entry

Users can add transactions by speaking in natural language.

- **Implementation:**
  - The `VoiceInputScreen.js` provides the UI for voice input.
  - The `AudioRecordingManager.js` utility handles the audio recording, ensuring that only one recording is active at a time.
  - The recorded audio is sent to the `transcribeAndParseAudio` function in `src/api/gemini.js`.
  - This function first uses the Google Speech-to-Text API to transcribe the audio and then uses the Gemini API to parse the transcribed text into a structured transaction object.
- **Flow:**
  1. User records their transaction details in voice.
  2. The audio is converted to text.
  3. The text is parsed by the AI to extract the amount, description, category, and date.
  4. The parsed data is presented to the user for confirmation before being saved.

### 5.2.3 OCR Receipt Scanning Transaction Entry

Users can scan receipts to automatically create transactions.

- **Implementation:**
  - The `CameraInputScreen.js` allows users to take a photo of a receipt or select one from their gallery.
  - The `expo-image-picker` library is used for accessing the camera and image library.
  - The selected image is converted to a base64 string and sent to the `parseImageToTransaction` function in `src/api/gemini.js`.
  - This function uses the Gemini Vision model to perform OCR on the image and extract transaction details.
- **Flow:**
  1. User captures or selects a receipt image.
  2. The image is processed by the AI to extract the total amount, merchant name, date, and other details.
  3. The extracted information is used to pre-fill the transaction form.

### 5.2.4 FinChat AI Assistant

A conversational AI assistant, "FinChat," helps users get insights into their finances.

- **Implementation:**
  - The `ChatScreen.js` provides the chat interface.
  - User messages are sent to the `askGemini` function in `src/api/gemini.js`.
  - This function constructs a prompt that includes the user's message and their recent transaction history to provide context to the AI.
  - The Gemini API generates a response, which is then displayed to the user.
- **Capabilities:**
  - Answer questions about spending habits.
  - Provide summaries of expenses.
  - Offer personalized financial insights.
  - Supports multilingual conversations (English, Tamil, and "Tanglish").

### 5.2.5 Goal Tracking System

The application includes a system for creating and tracking financial goals.

- **Implementation:**
  - The `useGoals.js` hook encapsulates the logic for managing financial goals.
  - The `financial_goals` table in the Supabase database stores the goals.
  - Users can create new goals with a target amount and date.
  - The system allows users to add contributions to their goals and track their progress.
- **Features:**
  - Create, view, and update financial goals.
  - Track the current amount saved towards each goal.
  - View a list of all goals, with unachieved goals prioritized.
