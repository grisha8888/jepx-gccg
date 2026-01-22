# Regression Test: Feature #21 - Dashboard shows recent simulations

## Test Date
2026-01-22

## Feature Description
Dashboard displays quick access links to recent simulations

## Verification Summary

### ✅ ALL STEPS PASSED - NO REGRESSION DETECTED

All feature steps verified with browser automation:

1. **Step 1: Log in and navigate to dashboard** ✅
   - Successfully accessed dashboard using dev=true mode
   - URL: `http://localhost:3001/dashboard?dev=true`

2. **Step 2: Create a simulation (or verify existing ones)** ✅
   - Found 5 existing simulations in the system
   - Simulations ID: 1, 2, 3, 4, 5

3. **Step 3: Verify recent simulations section is visible** ✅
   - "Recent Simulations" section is clearly visible on the dashboard
   - Section includes:
     - Heading "Recent Simulations" with icon
     - Subtitle "Your latest simulation runs"
     - "View All" link to simulations list

4. **Step 4: Verify simulation names are displayed** ✅
   - Simulation names visible:
     - "USER1_SECURITY_TEST_SIM_135" (3 instances)
     - "TEST_SIM_56_VERIFY" (2 instances)
   - Each simulation card shows:
     - Simulation name
     - Status badge (Completed)
     - Asset name
     - Strategy name
     - Date range
     - Time ago (e.g., "about 2 hours ago")
     - P&L amount (e.g., "+￥0")

5. **Step 5: Click on a simulation link** ✅
   - Clicked on first simulation link (USER1_SECURITY_TEST_SIM_135, ID: 5)
   - Link successfully triggered navigation

6. **Step 6: Verify navigation to simulation detail page** ✅
   - Successfully navigated to `/dashboard/simulations/5?dev=true`
   - Page displays complete simulation details:
     - **Header**: Simulation name "USER1_SECURITY_TEST_SIM_135" with "Completed" badge
     - **Date Range**: 2025年1月1日 - 2025年1月3日
     - **Financial Metrics**:
       - Net P&L: ¥0
       - Total Revenue: ¥0
       - Total Cost: ¥0
       - Total Cycles: 0.0
       - Average Daily P&L: ¥0
     - **Battery Asset Details**:
       - Name: USER1_UPDATED_ASSET_135
       - Region: kyushu
       - Power Capacity: 1.00 MW
       - Energy Capacity: 2.00 MWh
       - Round Trip Efficiency: 85.0%
     - **Trading Strategy Details**:
       - Name: USER1_SECURITY_TEST_STRATEGY_135
       - Type: simple arbitrage
       - Description: Test strategy for security testing
     - **Actions**: Export CSV and Delete Simulation buttons

## Technical Verification

### Console Errors
- ✅ **Zero console errors** during entire test session

### API Calls
- ✅ All API endpoints responded successfully
- No 401/403/404 errors during navigation

### UI/UX
- ✅ Dashboard layout renders correctly
- ✅ Recent Simulations section properly styled
- ✅ Simulation cards display all required information
- ✅ Links are clickable and properly styled
- ✅ Navigation maintains dev=true parameter
- ✅ Detail page shows all simulation information

### Data Integrity
- ✅ Simulation data loads correctly from database
- ✅ Asset and strategy information properly linked
- ✅ Financial calculations display correctly
- ✅ Date formatting works properly (Japanese dates)

## Screenshots

1. **feature-21-dashboard-initial.png**
   - Shows dashboard with Recent Simulations section
   - 5 simulation cards visible
   - Market Overview section also visible

2. **feature-21-simulation-detail-page.png**
   - Shows simulation detail page for ID 5
   - All simulation details visible
   - Export CSV and Delete buttons present

## Test Environment

- **URL**: http://localhost:3001
- **Mode**: Development mode with dev=true parameter
- **User**: Dev User (dev@example.com)
- **Region**: Kyushu
- **Browser**: Playwright automated browser

## Conclusion

**Feature #21: PASSING ✅** (no regression detected)

All dashboard recent simulations functionality is working correctly:
- Recent simulations section displays properly
- Simulation names and details are visible
- Links navigate correctly to detail pages
- Detail pages show complete simulation information
- No console errors or UI issues

The feature continues to work as expected with no regressions introduced since it was originally implemented.

## Test Duration
Approximately 5 minutes
