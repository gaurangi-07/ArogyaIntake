# HDIMS – Health Data Information & Management System

> **Government of NCT of Delhi — Health & Family Welfare Department (2024)**  
> *“Connecting Healthcare. Empowering Better Decisions.”*

---

## 1. Executive Summary

**HDIMS (Health Data Information & Management System)** is a comprehensive mobile and centralized data management system built for public hospitals, district health authorities, and state health directorates across the National Capital Territory (NCT) of Delhi.

The system streamlines healthcare performance data flow across administrative tiers:
- **Facility / Hospital Level:** Medical data entry, monthly performance submission,bed tracking, scheme accounting.
- **District Level:** CDMO (Chief District Medical Officer) review, inspection, approval, rejection with mandatory correction remarks.
- **State / UT Level:** DGHS (Director General of Health Services) statewide monitoring, district performance metrics, trend analysis, and capacity forecasting.

---

## 2. Technology Stack

### Mobile Frontend
- **Framework:** React Native with Expo SDK 52
- **Language:** JavaScript (ES6+)
- **Navigation:** React Navigation v6 (Native Stack + Bottom Tabs)
- **Design System:** Custom Government Healthcare UI (Clean, high accessibility, responsive)
- **Icons:** Expo Vector Icons (`Ionicons`)
- **API Client:** Axios with JWT Interceptors & Session Handling
- **Storage & Offline:** `@react-native-async-storage/async-storage` for local drafts and sync

### Backend API & Database
- **Runtime:** Node.js (v18+)
- **Framework:** Express.js
- **ORM:** Prisma ORM
- **Database:** PostgreSQL
- **Security:** JWT Authentication, bcrypt password hashing, Role-Based Access Control (RBAC) middleware, strict numeric/bed occupancy validation

---

## 3. UI/UX Design System & Color Palette

Designed according to government healthcare standards prioritizing legibility, intuitive data entry, and clarity:

| Element | Color Code | Purpose |
|---|---|---|
| **Primary** | `#16834A` | Government Dark Green — Main actions, branding, primary buttons |
| **Secondary** | `#E8F5E9` | Light Green — Accent badges, cards, active tab highlights |
| **Background** | `#F8FAFC` / `#FFFFFF` | Clean white/light slate for high contrast and readability |
| **Accent** | `#F4A340` | Warm Orange — Pending actions, under-review statuses, alerts |
| **Text Primary** | `#263238` | Dark Gray — High readability typography |
| **Text Secondary** | `#64748B` | Slate Gray — Subtitles, helper text |
| **Error / Alert** | `#DC3545` | Government Red — Rejection notices, validation errors |

---

## 4. Pre-configured Demo Accounts

For testing all three administrative tiers, pre-configured accounts with sample data are ready:

| Role | Name | Email / Employee ID | Password | Access Scope |
|---|---|---|---|---|
| **Hospital Staff** | Dr. Rajesh Kumar | `staff@hdims.delhi.gov.in` / `EMP-HOS-101` | `Password@123` | Lok Nayak Hospital (LNJP) |
| **District Officer** | Dr. Sunita Mehra | `district@hdims.delhi.gov.in` / `EMP-DIS-201` | `Password@123` | Central Delhi District |
| **Super Admin** | Dr. Arvind Sen | `admin@hdims.delhi.gov.in` / `EMP-ADM-301` | `Password@123` | Statewide (All Districts) |

*(Quick 1-tap autofill buttons are built directly into the mobile Login Screen.)*

---

## 5. Application Screens & Features

### 1. Splash Screen
- Clean official emblem, application title, tagline, and department accreditation with animated transition.

### 2. Login Screen
- Single identifier input accepting either **Official Email** or **Employee ID**.
- Password input with secure show/hide toggle.
- Development mode quick-login cards for 1-tap credential auto-fill.
- Official password reset guidelines prompt.

### 3. Hospital Staff Dashboard
- Welcome header with medical officer identity, facility name, facility code (`DL-HOS-001`), and reporting period.
- **4 Real-time Metric Cards:** Total OPD, Total IPD, Available Beds, Reports Submitted.
- **Quick Action Buttons:** Add New Report, View Reports.
- **Recent Submissions Section:** Period, status badges, timestamps, audit trail link.
- **Notifications Preview:** Real-time feedback from CDMO.

### 4. Healthcare Data Entry Screen (5-Step Form)
- **Section 1: Hospital Information:** Auto-populated facility code, district, month and year selectors.
- **Section 2: Patient Statistics:** OPD patients, IPD admissions, Emergency cases, Discharges, Inpatient deaths.
- **Section 3: Maternal & Child Healthcare (MCH):** Pregnancies registered, Antenatal Checkups (ANC), Institutional Deliveries, Immunizations.
- **Section 4: Healthcare Infrastructure:** Total bed capacity, Occupied beds, **Auto-Calculated Available Beds (`Available = Total - Occupied`)**, Active Doctors, Nurses, Functional Equipment.
- **Section 5: Government Health Schemes:** Delhi Arogya Kosh & State health schemes registrations, treated patients, processed applications.
- **Validation:** Automatic non-negative checks, occupancy logic checks, interactive step progress bar, **Save as Draft** (online + offline fallback), and confirmation popup before submission.

### 5. Submission Confirmation & Success Screen
- Official checkmark, unique Report ID, timestamp, status banner, and navigation back to dashboard or report index.

### 6. My Reports Screen
- Filter tabs: `All`, `Submitted`, `Approved`, `Rejected`, `Drafts`.
- Search by hospital name or facility code.
- Status indicator pills:
  - **Draft:** Slate Gray
  - **Submitted:** Blue
  - **Under Review:** Orange
  - **Approved:** Green
  - **Rejected:** Red
- Direct editing for drafts, resubmission for rejected reports, with approved reports locked against direct tampering.

### 7. Report Detail Screen & Audit Trail
- Comprehensive card-by-card breakdown of all 5 performance sections.
- Rejection alert box with reviewing officer remarks and timestamp.
- Official approval certificate card.
- Chronological audit history log showing state transitions (`DRAFT` → `SUBMITTED` → `REJECTED` → `SUBMITTED` → `APPROVED`).
- In-place regulatory action buttons for District Officers (**Approve** / **Request Corrections**).

### 8. District Officer Dashboard
- Scoped to hospitals in the officer's district (e.g. Central Delhi).
- Statistics: Registered facilities, submitted reports, pending approvals, approved, rejected.
- **Pending Review Queue:** Quick-action cards for pending hospital reports.
- **Hospital Reporting Status List:** Compliance tracking for each facility.

### 9. Super Admin Dashboard
- Statewide aggregated metrics across all 6 NCT Delhi districts.
- Filter controls: Filter by District, Hospital, Month, and Year.
- District-wise performance breakdown.
- Monthly reporting trends.
- Hospital-wise compliance registry.

### 10. Notifications Screen & Offline Support
- Real-time alerts for approvals, rejection remarks, submission acknowledgements.
- Unread counter, mark as read, mark all read.
- **Offline Support:** Unfinished reports are safely saved to device AsyncStorage (`@hdims_offline_drafts`) if internet is interrupted. A banner notifies the officer of pending sync with a 1-tap **Sync Now** action.

---

## 6. Project Directory Structure

```
SwasthyaSetu/
└── hdims/
    ├── backend/
    │   ├── src/
    │   │   ├── controllers/
    │   │   │   ├── approvalController.js
    │   │   │   ├── authController.js
    │   │   │   ├── dashboardController.js
    │   │   │   ├── hospitalController.js
    │   │   │   ├── notificationController.js
    │   │   │   └── reportController.js
    │   │   ├── middleware/
    │   │   │   ├── auth.js
    │   │   │   ├── errorHandler.js
    │   │   │   └── validation.js
    │   │   ├── routes/
    │   │   │   ├── approvalRoutes.js
    │   │   │   ├── authRoutes.js
    │   │   │   ├── dashboardRoutes.js
    │   │   │   ├── hospitalRoutes.js
    │   │   │   ├── notificationRoutes.js
    │   │   │   └── reportRoutes.js
    │   │   ├── utils/
    │   │   │   └── prisma.js
    │   │   ├── app.js
    │   │   └── server.js
    │   ├── prisma/
    │   │   ├── schema.prisma
    │   │   └── seed.js
    │   ├── test-workflow.js
    │   ├── package.json
    │   └── .env
    │
    └── mobile/
        ├── src/
        │   ├── assets/
        │   │   ├── icon.png
        │   │   └── splash.png
        │   ├── components/
        │   │   ├── Button.js
        │   │   ├── ConfirmationModal.js
        │   │   ├── Header.js
        │   │   ├── InputField.js
        │   │   ├── OfflineBanner.js
        │   │   ├── StatCard.js
        │   │   └── StatusBadge.js
        │   ├── context/
        │   │   └── AuthContext.js
        │   ├── navigation/
        │   │   └── AppNavigator.js
        │   ├── screens/
        │   │   ├── DataEntryScreen.js
        │   │   ├── DistrictOfficerDashboardScreen.js
        │   │   ├── HospitalDashboardScreen.js
        │   │   ├── LoginScreen.js
        │   │   ├── MyReportsScreen.js
        │   │   ├── NotificationsScreen.js
        │   │   ├── ProfileScreen.js
        │   │   ├── ReportDetailScreen.js
        │   │   ├── SplashScreen.js
        │   │   ├── SubmissionSuccessScreen.js
        │   │   └── SuperAdminDashboardScreen.js
        │   ├── services/
        │   │   ├── api.js
        │   │   └── offlineStorage.js
        │   └── utils/
        │       └── theme.js
        ├── App.js
        ├── app.json
        ├── babel.config.js
        └── package.json
```

---

## 7. Setup & Execution Instructions

### Prerequisites
- Node.js (v18+)
- PostgreSQL (running locally or cloud instance)
- Expo Go app on mobile (or iOS Simulator / Android Emulator)

### A. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd hdims/backend
   ```
2. Check database connection string in `.env`:
   ```env
   PORT=5001
   DATABASE_URL="postgresql://localhost:5432/hdims_db?schema=public"
   JWT_SECRET="hdims_secret_key_delhi_health_dept_2024"
   ```
3. Push database schema and populate seed data:
   ```bash
   npx prisma db push
   node prisma/seed.js
   ```
4. Start the backend API server:
   ```bash
   npm start
   ```
   *Health Check URL:* `http://localhost:5001/api/health`

5. Verify end-to-end integration:
   ```bash
   node test-workflow.js
   ```

### B. Mobile App Setup
1. Navigate to the mobile directory:
   ```bash
   cd hdims/mobile
   ```
2. Start Expo development server:
   ```bash
   npm start
   ```
3. Scan the QR code using **Expo Go** (Android) or the Camera app (iOS), or press `i` for iOS Simulator or `a` for Android Emulator.

---

## 8. Regulatory Compliance & Security
- **Role-Based Scoping:** Enforced at the database and API middleware layer. Hospital staff cannot access reports from other facilities; District Officers cannot approve outside their district.
- **Audit Immutability:** Approved reports cannot be overwritten directly. Any modifications trigger history tracking with timestamp, user ID, and remarks.
- **Password Security:** Salted bcrypt hashing with strict minimum complexity standards.
