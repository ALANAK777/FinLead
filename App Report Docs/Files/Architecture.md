# FINLEAD SYSTEM ARCHITECTURE

## COMPLETE ARCHITECTURE OVERVIEW

FinLead is built on a modern, scalable architecture that combines React Native frontend, Supabase backend, and Google Gemini AI services to deliver an intelligent, multi-modal personal finance management system.

---

## 1. PRESENTATION LAYER (FRONTEND)

### 1.1 Technology Stack
- **Framework**: React Native 0.81.4
- **SDK**: Expo 54.0.12
- **Navigation**: React Navigation 7.x
- **State Management**: React Context API
- **UI Components**: Custom + Expo components

### 1.2 Core Modules

#### A. Authentication Module
- User Registration (Email/Password)
- User Login
- Password Recovery
- Session Management
- Profile Management
- Supabase Auth Integration

#### B. 3-in-1 Multi-Modal Input System
**1. Manual Input Module**
- Traditional form-based transaction entry
- Category selection with icons
- Date picker (current/backdated entries)
- Amount input with validation
- Description and notes fields
- Real-time validation

**2. Voice Recognition Module**
- Voice recording (Expo AV)
- Audio-to-text conversion
- Google Gemini AI NLP processing
- Multi-language support (English, Tamil, Hindi, Tanglish)
- Natural language parsing
- Transaction entity extraction:
  - Amount detection
  - Category inference
  - Date extraction (relative dates: "yesterday", "last week")
  - Transaction type identification (income/expense)
- Voice waveform animation
- Real-time transcription display

**3. OCR Receipt Scanning Module**
- Camera interface (Expo Camera)
- Image capture and preprocessing
- Google Gemini Vision AI integration
- Intelligent data extraction:
  - Merchant name/description
  - Total amount calculation
  - Discount and tax parsing
  - Multiple line items recognition
  - Date extraction
- Preview and edit interface
- Automatic category suggestion
- Multi-format receipt support (thermal, printed, handwritten)

#### C. AI Integration Layer
**1. FinChat AI Assistant**
- Conversational interface
- Google Gemini 1.5 Flash integration
- Context-aware responses
- Transaction history analysis
- Multi-language chat (English, Tamil, Hindi, Tanglish)
- Suggested query bubbles
- Text-to-speech output (Expo Speech)
- Real-time conversation management
- Financial insights generation:
  - Spending analysis
  - Category breakdown
  - Trend detection
  - Budget recommendations
  - Goal progress updates

**2. Smart Budget Creation AI**
- 3-month spending pattern analysis
- Category-wise expenditure identification
- Trend and seasonality detection
- Automated budget allocation
- Personalized budget recommendations
- Spending anomaly detection
- Budget optimization suggestions

**3. Voice & Vision AI Processing**
- Unified AI processing pipeline
- Voice transaction parsing
- Receipt OCR extraction
- Automatic categorization
- Merchant-based category suggestion
- Multi-language text processing
- Image enhancement preprocessing

#### D. Adaptive Dual Mode System
**1. Normal Mode (Beginner-Friendly)**
- Simplified Dashboard:
  - Income vs. Expense overview
  - Current balance display
  - Recent transactions list (last 5)
  - Quick add transaction button
- Basic Transaction Management:
  - Add/Edit/Delete transactions
  - Simple category filtering
  - Search functionality
- Fundamental Analytics:
  - Category-wise spending visualization
  - Monthly income/expense charts
- Limited AI Features:
  - Basic voice input
  - Limited OCR scans per month
- Profile & Settings

**2. Pro Mode (Advanced Financial Management)**
- Enhanced Dashboard:
  - All Normal Mode features
  - Budget overview cards
  - Goal progress summary
  - Spending by category (Pie chart)
  - Monthly trend (Bar chart)
  - Budget alert section
  - Quick actions panel
- Category-wise Budget Management:
  - Create unlimited budgets
  - Set spending limits
  - Budget rollover configuration
  - Real-time progress tracking
  - Visual alerts (70%, 90%, 100% thresholds)
- Advanced Goal Tracking:
  - Multiple financial goals
  - Target amount and deadline setting
  - Priority-based allocation
  - Automated fund distribution
  - Goal transfer management
  - Achievement tracking
- FinChat AI Assistant Access:
  - Unlimited AI conversations
  - Advanced financial insights
  - Personalized recommendations
- Month-End Analysis Reports:
  - Current vs. previous month comparison
  - Budget performance analysis
  - Category breakdown
  - Savings rate calculation
  - AI-generated insights
- Unlimited Voice & OCR Features
- Advanced Export Options:
  - CSV/PDF reports
  - Customizable date ranges
  - Email sharing

#### E. Transaction Management Module
- Transaction CRUD operations
- Real-time transaction list
- Date-based grouping
- Advanced filtering:
  - By date range
  - By category
  - By type (Income/Expense)
  - By amount range
- Search functionality
- Swipe-to-delete
- Bulk operations
- Transaction details view

#### F. Budget Management Module (Pro Mode)
- Category budget creation
- Budget limit setting
- Progress monitoring
- Alert configuration
- Budget editing/deletion
- Rollover management
- Budget analytics
- Real-time updates

#### G. Goal Management Module (Pro Mode)
- Goal creation interface
- Target amount and date setting
- Priority level configuration
- Goal progress visualization
- Fund allocation interface
- Manual contribution
- Automated distribution configuration
- Goal achievement tracking

#### H. Analytics & Reporting Module
- Dashboard visualizations
- Pie charts (category distribution)
- Bar charts (monthly trends)
- Progress indicators
- Month-end analysis reports
- Export to PDF/CSV
- Email sharing
- Report customization

#### I. Notification Module
- Push notification service
- Budget alert notifications (70%, 90%, 100%)
- Goal deadline reminders
- Month-end report notifications
- Achievement celebrations
- Transaction confirmations
- Notification center
- Preferences management

---

## 2. APPLICATION LAYER (BUSINESS LOGIC)

### 2.1 Service Layer

#### A. Authentication Service
- User registration logic
- Login validation
- Session token management
- Password encryption
- Profile CRUD operations
- Mode switch handling

#### B. Transaction Service
- Transaction validation
- CRUD operations
- Category assignment
- Date normalization
- Amount calculations
- Balance updates

#### C. Budget Service
- Budget creation/validation
- Spending limit calculations
- Progress monitoring
- Alert triggering (70%, 90%, 100%)
- Rollover logic
- Budget vs. actual analysis

#### D. Goal Service
- Goal validation
- Progress calculation
- Automated distribution algorithm
- Priority-based allocation
- Fund transfer logic
- Achievement detection

#### E. AI Service Integration
- Google Gemini API calls
- Voice processing pipeline
- OCR processing pipeline
- Chat context management
- Response formatting
- Multi-language handling

#### F. Analytics Service
- Data aggregation
- Statistical calculations
- Trend analysis
- Report generation
- Export formatting (CSV/PDF)

#### G. Notification Service
- Alert generation
- Push notification delivery
- Notification scheduling
- Preference management

---

## 3. DATA LAYER (BACKEND)

### 3.1 Database Architecture (Supabase PostgreSQL)

#### Core Database Tables

**1. Profiles Table**
- User authentication data
- Personal information
- App mode settings (Normal/Pro)
- Mode switch history
- Profile preferences

**2. Categories Table**
- Default categories
- Custom user categories
- Category icons and colors
- Transaction type (Income/Expense)

**3. Transactions Table**
- Transaction records
- User association
- Category linkage
- Amount and type
- Transaction date
- Description and notes

**4. Budgets Table (Pro Mode)**
- Category-specific budgets
- Monthly spending limits
- Alert thresholds
- Rollover settings
- Start/End dates

**5. Monthly Budgets Table (Pro Mode)**
- Aggregate monthly budget
- Total allocated amount
- Unallocated funds tracking

**6. Financial Goals Table (Pro Mode)**
- Goal definitions
- Target amounts and dates
- Current progress
- Priority levels
- Achievement status

**7. Goal Contributions Table (Pro Mode)**
- Contribution history
- Source tracking
- Contribution notes
- Timestamps

**8. AI Insights Table**
- AI-generated insights
- Insight types
- Read status
- Creation timestamps

**9. Automated Transfers Table (Pro Mode)**
- Transfer rules
- Execution schedules
- Last executed dates
- Enable/disable status

**10. Mode Switch Schedule Table**
- Mode transition tracking
- Scheduled switches
- Current and target modes

**11. Goals Distribution Table (Pro Mode)**
- Distribution percentages
- Goal associations
- Active status

### 3.2 Supabase Services

#### A. Supabase Database
- PostgreSQL database
- Real-time subscriptions
- Row-level security (RLS)
- Database triggers
- Indexes for performance

#### B. Supabase Auth
- Email/Password authentication
- Session management
- JWT tokens
- Password recovery
- Email verification

#### C. Supabase Storage
- Receipt image storage
- Profile picture storage
- Report file storage
- Secure file access

#### D. Supabase Realtime
- Live database updates
- Transaction synchronization
- Budget updates
- Goal progress updates

---

## 4. EXTERNAL SERVICES LAYER

### 4.1 Google Gemini AI Services

#### A. Gemini 1.5 Flash (Text AI)
- Natural language processing
- Voice transcription analysis
- Chat conversation handling
- Context understanding
- Multi-language support
- Financial insight generation
- Spending pattern analysis

#### B. Gemini Vision AI
- Receipt image processing
- OCR text extraction
- Layout understanding
- Merchant detection
- Amount calculation
- Discount/tax parsing
- Multi-format support

### 4.2 Audio Services
- **Expo AV**: Audio recording
- **Expo Speech**: Text-to-speech output

### 4.3 Camera Services
- **Expo Camera**: Receipt capture
- **Image preprocessing**: Enhancement for OCR

---

## 5. INFRASTRUCTURE LAYER

### 5.1 Development Environment
- **Version Control**: Git/GitHub
- **Package Manager**: npm/yarn
- **Build System**: Expo EAS Build
- **Testing**: Jest (Unit tests)

### 5.2 Deployment
- **Android**: APKPure, Uptodown
- **Build Service**: Expo Application Services (EAS)
- **CI/CD**: Automated builds

### 5.3 Monitoring
- **Performance**: Expo Performance Monitoring
- **Crash Reporting**: Expo Crash Reports
- **Analytics**: Custom analytics

---

## 6. SECURITY ARCHITECTURE

### 6.1 Authentication Security
- Supabase Auth with JWT
- Encrypted password storage
- Session timeout management
- Secure token refresh

### 6.2 Data Security
- HTTPS-only communication
- Encrypted API keys (environment variables)
- Row-level security (RLS) in database
- Secure file storage with access control

### 6.3 API Security
- Google Gemini API key protection
- Rate limiting
- Request validation
- Error handling without data leakage

---

## 7. ARCHITECTURE PATTERNS

### 7.1 Design Patterns Used
- **MVC Pattern**: Model-View-Controller separation
- **Context API Pattern**: Global state management
- **Service Layer Pattern**: Business logic abstraction
- **Repository Pattern**: Database access abstraction
- **Factory Pattern**: AI service instantiation

### 7.2 Architectural Principles
- **Separation of Concerns**: Clear layer boundaries
- **Modularity**: Independent, reusable modules
- **Scalability**: Horizontal scaling capability
- **Maintainability**: Clean code structure
- **Performance**: Optimized queries and caching

---

## 8. DATA FLOW ARCHITECTURE

### 8.1 Transaction Entry Flow
```
User Input (Manual/Voice/OCR)
    ↓
Input Processing Layer (Validation/AI Processing)
    ↓
Transaction Service (Business Logic)
    ↓
Supabase Database (Data Persistence)
    ↓
Real-time Updates (Supabase Realtime)
    ↓
UI Updates (React State Management)
    ↓
Dashboard Refresh (Visual Feedback)
```

### 8.2 AI Processing Flow
```
User Query/Voice/Image
    ↓
AI Service Layer (Request Formatting)
    ↓
Google Gemini API (Processing)
    ↓
Response Parser (Data Extraction)
    ↓
Business Logic Layer (Validation)
    ↓
Data Layer (Storage if needed)
    ↓
Presentation Layer (Display Results)
```

### 8.3 Budget Alert Flow
```
Transaction Created
    ↓
Budget Service (Check Spending)
    ↓
Threshold Detection (70%, 90%, 100%)
    ↓
Notification Service (Generate Alert)
    ↓
Push Notification (Deliver to User)
    ↓
Notification Center (Store Notification)
```

### 8.4 Month-End Analysis Flow
```
Month End Trigger (Scheduled Job)
    ↓
Analytics Service (Data Aggregation)
    ↓
AI Insights Generation (Gemini AI)
    ↓
Report Creation (PDF/JSON)
    ↓
Storage (Supabase Storage)
    ↓
Notification (User Alert)
    ↓
Dashboard Update (Report Available)
```

---

## 9. TECHNOLOGY STACK SUMMARY

### Frontend
- React Native 0.81.4
- Expo 54.0.12
- React Navigation 7.x
- React Context API
- Expo Camera
- Expo AV
- Expo Speech
- React Native Gifted Charts

### Backend
- Supabase (PostgreSQL)
- Supabase Auth
- Supabase Storage
- Supabase Realtime

### AI Services
- Google Gemini 1.5 Flash
- Google Gemini Vision AI

### Development Tools
- Git/GitHub
- npm/yarn
- Expo EAS Build
- Jest Testing

### Deployment
- APKPure (Android)
- Uptodown (Android)

---

## ARCHITECTURE DIAGRAM GENERATION PROMPT

```
Create a professional system architecture diagram for FinLead Personal Finance Management Application:

**Title**: "FinLead System Architecture"

**LAYER 1: MOBILE APPLICATION (TOP)**
Box labeled "React Native + Expo Mobile App"

Three main feature clusters inside:

1. **3-in-1 Multi-Modal Input** (Blue)
   - Manual Entry
   - Voice Recognition
   - OCR Receipt Scanning

2. **AI Integration** (Purple)
   - FinChat AI Assistant
   - Smart Budget Creation
   - Voice & Vision AI

3. **Dual Mode System** (Green)
   - Normal Mode
   - Pro Mode

**LAYER 2: BUSINESS LOGIC (MIDDLE)**
Box labeled "Service Layer"
- Authentication Service
- Transaction Service
- Budget & Goal Service
- AI Processing Service
- Analytics Service

**LAYER 3: DATABASE (SUPABASE)**
Box labeled "Supabase Backend"
- PostgreSQL Database (11 tables)
- Real-time Sync
- Authentication
- Storage

**LAYER 4: EXTERNAL SERVICES (BOTTOM)**
Two boxes:
1. "Google Gemini AI"
   - Text AI (NLP, Chat)
   - Vision AI (OCR)

2. "Additional Services"
   - Audio Recording
   - Camera
   - Speech

**Connections:**
- Arrows showing data flow from top to bottom
- Bidirectional arrows between layers
- Label key connections: "API Calls", "Real-time Updates", "AI Processing"

**Design Style:**
- Clean, modern layout
- Rounded rectangles
- Color-coded layers (Blue, Purple, Green, Orange)
- Simple icons for each component
- White background
- Clear labels
- Professional enterprise style
```

---

## FLOW DIAGRAM GENERATION PROMPT

```
Create a detailed user flow diagram for FinLead Application showing key user journeys:

**Title**: "FinLead - User Flow Diagram"

**FLOW 1: TRANSACTION ENTRY FLOW (Horizontal Layout)**

Start → Transaction Entry Screen → Choose Input Method

Three parallel paths:

Path 1: Manual Input
- Add Transaction Form
- Enter Amount, Category, Date
- Save → Success

Path 2: Voice Input
- Voice Recording Screen
- Speak Transaction
- AI Processing (Gemini)
- Preview Parsed Data
- Confirm → Success

Path 3: OCR Receipt Scan
- Camera Screen
- Capture Receipt
- AI Processing (Gemini Vision)
- Preview Extracted Data
- Edit if needed
- Confirm → Success

All paths converge to:
→ Transaction Saved → Dashboard Updated → Budget Updated (if Pro Mode) → Notification Sent

---

**FLOW 2: AI CHAT FLOW (Vertical Layout)**

Dashboard → Chat Icon
↓
FinChat Screen
↓
Choose Input: Text / Voice / Suggested Query
↓
AI Processing (Gemini)
↓
Generate Response (with context from transaction history)
↓
Display Answer
↓
Optional: Text-to-Speech / Share / Ask Follow-up

---

**FLOW 3: PRO MODE FEATURES FLOW (Branching Layout)**

Pro Mode Dashboard
↓
Three main branches:

Branch 1: Budget Management
- View Budgets
- Create/Edit Budget
- Set Category Limits
- Monitor Progress
- Receive Alerts (70%, 90%, 100%)

Branch 2: Goal Tracking
- View Goals
- Create Goal (Target, Deadline)
- Add Funds
- Auto Distribution
- Track Progress
- Achievement Notification

Branch 3: Month-End Analysis
- Auto Trigger (Month End)
- Generate Report
- View Analysis
- Compare Previous Month
- AI Insights
- Export PDF

---

**FLOW 4: MODE SWITCHING FLOW (Simple Linear)**

Settings → Mode Selection
↓
Choose: Normal ↔ Pro
↓
If Pro Mode Selected:
→ Pro Setup Wizard
   - Set Budgets
   - Create Goals
   - Configure Preferences
↓
Mode Activated → Dashboard Updated

---

**Design Requirements:**
- Clear start and end points (rounded rectangles)
- Decision diamonds where user makes choices
- Process boxes (rectangles) for actions
- Color coding:
  - Manual Input: Blue
  - Voice Input: Green
  - OCR Input: Orange
  - AI Processing: Purple
  - Success states: Green
  - Pro Mode features: Dark Blue
- Arrows with labels showing data flow
- Icons for each step (camera, microphone, etc.)
- Clean, professional flowchart style
- White background
- Readable fonts
- Logical top-to-bottom or left-to-right flow
```

---

*Last Updated: October 17, 2025*
*FinLead System Architecture v1.0*
