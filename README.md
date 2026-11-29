# SwasthyaSetu — HDIMS Healthcare Mobile Application

This repository contains the complete implementation of **HDIMS (Health Data Information & Management System)** for the Government of NCT of Delhi's Health and Family Welfare Department (2024).

Please refer to the comprehensive documentation in [hdims/README.md](file:///Users/gaurangisrivastava/SwasthyaSetu/hdims/README.md).

### Quick Start
- **Backend API Server:**
  ```bash
  cd hdims/backend
  npm run setup     # pushes Prisma schema and seeds sample hospitals & demo accounts
  npm start         # runs Express server on port 5001
  node test-workflow.js # runs full automated end-to-end integration test
  ```

- **Mobile Application (React Native + Expo):**
  ```bash
  cd hdims/mobile
  npm start         # starts Expo bundler for iOS / Android / Web
  ```

### Demo Accounts
- **Hospital Staff:** `staff@hdims.delhi.gov.in` / `Password@123` (Lok Nayak Hospital)
- **District Officer:** `district@hdims.delhi.gov.in` / `Password@123` (Central Delhi CDMO)
- **Super Admin:** `admin@hdims.delhi.gov.in` / `Password@123` (DGHS State Level)
