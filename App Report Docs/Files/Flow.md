# Finmate App User Flow

## Complete User Journey Flow

### 1. App Launch & First Time Experience
```
App Start → Splash Screen → Onboarding (First time only) → Authentication
```

**Step 1: App Launch**
- App starts with `SplashScreen` 
- Checks if user has seen onboarding before (AsyncStorage: `@viewedOnboarding`)

**Step 2: Onboarding (New Users Only)**
- Shows `OnboardingScreen` with 4 slides:
  1. "Welcome to FinTrack AI" - Introduction
  2. "Track with Ease" - Transaction logging
  3. "Plan for Success" - Budgeting features  
  4. "Achieve Your Dreams" - Goals & AI guidance
- User can "Get Started" or "Skip"
- Sets onboarding flag to never show again

### 2. Authentication Flow

#### New User Registration Flow
```
SignUpScreen → Account Creation → SignInScreen → Mode Selection Page (Direct)
```

**Step 1: Sign Up Form (`SignUpScreen.js`)**
- User enters:
  - Full Name (required)
  - Email (required) 
  - Phone (optional)
  - Password (required, min 6 characters)
  - Confirm Password (must match)
- Form validation occurs
- Calls `AuthContext.signUp()` → `authService.signUp()`

**Step 2: Account Creation Success**
- Account created in Supabase
- User gets success message
- Automatically navigated to Sign In screen
- **After sign in, new users directly redirect to Mode Selection page**

#### Existing User Sign In Flow  
```
SignInScreen → Authentication → Profile Loading → Dashboard Page (Direct)
```

**Step 1: Sign In Form (`SignInScreen.js`)**
- User enters email and password
- Calls `AuthContext.signIn()` → `authService.signIn()`

**Step 2: Authentication Success**
- User session established
- Profile automatically fetched from database
- **Existing users directly redirect to Dashboard page**
- Auth state changes trigger navigation

### 3. Post-Authentication Flow

#### New User Setup Flow
```
Successful Sign In → Mode Selection → Pro Setup (if needed) → Main App
```

**Step 1: Mode Selection (`ModeSelectionScreen.js`)**
- Shown if user profile has no `app_mode` set
- Two options presented:

**Normal Mode:**
- Simple expense tracking
- AI-powered categorization  
- Spending insights & reports
- Simple dashboard view

**Pro Mode (Recommended):**
- Monthly budget planning
- Category-wise allocation
- Unallocated funds buffer
- Savings goal tracking
- Automatic fund transfers
- Overspend management

- User selects mode → Profile updated with `app_mode`

**Step 2: Pro Mode Setup (Pro Users Only)**
```
ProModeSetupScreen → Set Monthly Budget → Category Allocation → Final Review → Setup Complete
```

- Shown if user selected Pro Mode but `pro_setup_completed` is false
- **Detailed Pro Mode Setup Process:**
  1. **Set Monthly Budget**: User enters total monthly budget amount
  2. **Category Allocation**: User allocates funds to different expense categories (Food, Transport, Entertainment, etc.)
  3. **Unallocated Buffer**: System automatically calculates remaining funds as buffer
  4. **Final Review**: User reviews budget breakdown and allocations
  5. **Setup Complete**: Sets `pro_setup_completed` to true and proceeds to main app

#### Returning User Flow
```
Successful Sign In → App State Check → Main App
```

- If profile exists with `app_mode` set → Direct to main app
- If scheduled mode switches exist ment→ Process via `autoModeSwitchService`

### 4. Main Application Flow

#### App Navigation Structure
```
Main App → Bottom Tab Navigation (Dashboard/Transactions/Budgets*/Goals*)
*Budgets and Goals tabs only visible in Pro Mode
```

**Tab Navigation:**
1. **Dashboard** (Always available)
   - Overview of finances
   - Recent transactions display
   - Quick insights and spending trends
   - Add transaction FAB
   - **FinChat**: AI chat feature to discuss recent transactions and financial insights

2. **Transactions** (Always available)
   - Full transaction history
   - Filtering and search
   - Category management
   - Export options

3. **Budgets** (Pro Mode only)
   - Monthly budget overview
   - Category-wise spending
   - Budget vs actual tracking
   - Overage management

4. **Goals** (Pro Mode only)
   - Savings goals list
   - Progress tracking
   - Goal contributions
   - Achievement tracking

### 5. Core User Actions Flow

#### Adding Transactions
```
User wants to add transaction → Multiple input methods → Preview → Save
```

**Input Methods:**
1. **Manual Entry**: Tap FAB → `AddTransactionScreen` → Form input
2. **Voice Input**: Tap voice button → `VoiceInputScreen` → Speech-to-text
3. **Camera Input**: Tap camera → `CameraInputScreen` → Receipt scan
4. **Quick Add**: Use floating action button for fast entry

**Transaction Flow:**
- User inputs amount, description, category
- AI suggests category if not selected
- Preview screen shows final details
- Save to database
- Update budgets (Pro mode)
- Return to previous screen

#### Budget Management (Pro Mode)
```
Budgets Tab → Monthly Budget → Category Allocation → Monitoring
```

**Monthly Budget Setup:**
- Set total monthly budget amount
- Allocate funds to categories
- Set unallocated funds buffer
- Configure alerts (80% threshold default)

**Ongoing Management:**
- Monitor spending vs budget
- Handle overages from unallocated funds
- Receive budget alerts
- Adjust allocations as needed

#### Goals Management (Pro Mode) 
```
Goals Tab → Create Goal → Set Target → Track Progress → Achieve
```

**Goal Creation:**
- Define goal title and description
- Set target amount and date
- Choose contribution frequency
- Track progress over time

**Automatic Monthly Transfer:**
- **At month end, any remaining unallocated buffer funds automatically transfer to active goals**
- System prioritizes goals based on target dates and priority levels
- Users receive notifications about automatic goal contributions

### 6. Settings & Profile Management
```
Settings Screen → Profile Management → App Preferences → Mode Switching
```

**Key Settings:**
- Profile information and avatar
- App mode switching
- **Notification preferences and alerts**
- Export data options
- Category management
- **Spending trend analysis and reports**
- **Recent transaction management**
- Account management (sign out, reset)

#### Mode Switching Flow
```
Settings → Mode Switch → Schedule Change → Confirmation → Apply
```

- User can switch between Normal and Pro modes
- Can schedule future mode switches
- Data preserved during switches
- Pro features disabled in Normal mode

### 7. Additional Features Flow

#### AI Insights
- Generated automatically based on spending patterns
- Displayed in Dashboard and Notifications
- Provides recommendations and analysis

#### Notifications Page
```
Settings → Notifications → Alert Management → Spending Insights
```

**Notification Features:**
- Budget threshold alerts (80% spending warnings)
- Goal achievement notifications
- AI-generated spending insights
- Mode switch reminders
- **Recent transaction summaries**
- **Monthly spending trend notifications**
- Overage alerts and buffer usage notifications

#### Data Export
- PDF reports generation
- Transaction data export
- Previous month analysis
- Custom date ranges

## Summary of Key Decision Points

1. **First Launch**: Onboarding → Authentication
2. **New User**: Sign Up → Sign In → Mode Selection → Setup → Main App
3. **Returning User**: Sign In → Main App
4. **Mode Selection**: Normal (Simple) vs Pro (Advanced)
5. **Pro Setup**: Budget configuration required
6. **Main Usage**: Dashboard → Transactions → Budgets/Goals (Pro)
7. **Ongoing**: Transaction entry → Budget monitoring → Goal tracking

This flow ensures users are properly onboarded, authenticated, and guided to the appropriate features based on their selected mode while maintaining a smooth, intuitive experience throughout the app.