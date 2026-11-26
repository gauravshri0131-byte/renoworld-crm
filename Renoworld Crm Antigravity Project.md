# RENOWORLD ENTERPRISES — B2B Facility & Interior Operations CRM
**Antigravity Master Project File (`RENOWORLD_CRM_ANTIGRAVITY_PROJECT.md`)**

## 1. Executive Summary & Visual Mandate

**Client:** Renoworld Enterprises  
**Application Type:** B2B Facility Management, Interior Fit-Out & Multi-Branch Maintenance CRM Web Application  
**Aesthetic & UI/UX Standard:** Ultra-minimal, high-contrast SaaS interface inspired by **Linear**, **Attio**, and **Stripe Dashboard**, strictly matching the 4 reference UI mockups.  
**Build Strategy for Antigravity:** Strictly execute in **4 Sequential Phases** (Section 8) so Antigravity builds and verifies the UI/UX first, then wires the core data engine, then connects lifecycle modules, and finally locks in Role-Based Authentication (RBAC) and Excel sync without breaking code.

---

## 2. Visual Mockup Blueprint (Strict Screen-by-Screen UI Alignment)

Antigravity must replicate the exact layout, spacing, and visual hierarchy of the 4 approved reference mockups:

### Screen A: Role-Based Login & Workspace Access Portal (Split-Screen Layout)
- **Left Panel (`50%` width, `#0F172A` Deep Slate Navy background):**
  - Displays the **RENOWORLD ENTERPRISES** architectural logo and headline: *"B2B Facility Management, Interior Fit-Out & Multi-Branch Operations CRM"*.
  - Features a frosted glassmorphic telemetry card showing live highlights: `148 Active Jobs` (with emerald pulse dot), `100% WCR Traceability`, and `Multi-Branch Master ID Engine`.
- **Right Panel (`50%` width, `#F8FAFC` Warm White background):**
  - Centered elevated white card (`#FFFFFF`, `1px solid #E2E8F0`, subtle shadow, `16px` border radius).
  - Header: *"Welcome Back — Sign in to your workspace"*.
  - Inputs: `Email or Employee ID` and `Password` (with *"Forgot password?"* link).
  - **Quick Role Selector / Access Tier (2x2 Segmented Interactive Grid):** Allows 1-click demo role selection (and pre-fills credentials) for testing or signing in:
    1. **Super Admin** (*Full Control & Financials*)
    2. **Operations Manager** (*Master Register, Quotations & POs*)
    3. **Field Engineer** (*Site Visits, Work Execution & WCR Upload*)
    4. **Accounts & Billing** (*Consolidated Invoices, Payments & UTR*)
  - Primary CTA button: `#0F172A` full-width button *"Sign In to Workspace"* + bottom security pill *"Role-Based Access Control (RBAC) Enforced"*.

### Screen B: Executive Management Dashboard (`Dashboard Overview`)
- **Left Sidebar (`240px` fixed width, `#FFFFFF` background, `1px solid #E2E8F0` right border):**
  - Top Brand Header: **RENOWORLD ENTERPRISES** logo.
  - Navigation Items (with crisp outline icons and active `#0F172A` pill background with white text):
    1. `Management Dashboard`
    2. `Master Register`
    3. `Master ID Lifecycle Lookup`
    4. `Quotations`
    5. `Approvals & POs`
    6. `Work Execution & WCR`
    7. `Invoices & Billing`
    8. `Payments & Collections`
    9. `Clients & Branches`
  - Bottom Sidebar Footer: Active user profile badge, current **Role Pill**, and quick **Switch Role / Logout** control.
- **Top Header Bar:**
  - Page Title (`Dashboard Overview`), Global Master ID Search Input (`Search Master ID e.g. REN-26001...` with `Cmd/Ctrl + K` shortcut), Notification Bell, and `REN` Avatar badge.
- **8 KPI Metric Cards (2 Rows x 4 Columns Grid):**
  - Row 1: `Total Jobs` (`148`), `Open Jobs` (`42`), `Closed Jobs` (`106`), `Quotation Value` (`₹48.5L`).
  - Row 2: `Approved Value` (`₹41.2L`), `Invoice Value` (`₹36.8L`), `Received Value` (`₹29.4L`), and `Outstanding Balance` (`₹7.4L` — styled with a warm amber highlight fill `#FEF3C7` and `#F59E0B` border to draw immediate executive attention).
- **Bottom Panels:**
  - **12-Stage Pipeline Breakdown Bar / Filter Strip:** Shows job counts across all 12 `Current Status` stages (`New`, `Quotation Sent`, `Approval Pending`, `Approved`, `PO Received`, `Work In Progress`, `Completed`, `Invoice Raised`, `Part Payment`, `Payment Received`, `Closed`, `Cancelled`).
  - **Recent Active Jobs Table:** Shows `Master ID` (`REN-26001`), `Pipeline Status` chevron banner, `Branch Location`, `Service Type` pill badge (`Interior & Fit Out`, `AC / HVAC`, `Electrical`, `ATM Maintenance`), `Priority` badge (`High`, `Medium`, `Critical`/`Urgent`, `Low`), and `Updated On` status badge.

### Screen C: Master Register & 360° Lifecycle Inspector Drawer
- **Underlying View (`Master Register`):**
  - Full-width filterable data table with search input, status/priority/service-type filter dropdowns, and sticky `Master ID` column (`REN-26001`, `REN-26002`, `REN-26003`) alongside `Date`, `Customer Name`, `Branch Code`, `City/State`, `Service Type` pill, `Priority` pill, `Client SPOC`, and all remaining columns from the 36-column register.
- **Right Slide-Over Drawer (`Master ID 360° Lifecycle Inspector` — `55%` width overlay):**
  - Opens smoothly whenever any `Master ID` row is clicked or searched.
  - Header shows `Master ID` (`REN-26001`) and branch location subtitle (`Mumbai, Maharashtra`).
  - **Horizontal 6-Stage Progress Stepper:**
    `1. Job Logged` → `2. Quotation Sent` → `3. Approved & PO` → `4. Work & WCR Completed` → `5. Invoice Raised` → `6. Payment & Closure` (completed steps in sage/emerald green `#5B8C6E`, active step in deep slate `#0F172A`).
  - **Modular Bento Cards Inside Drawer (Displaying all 22 Search Dashboard Fields + Edit Actions):**
    - *Card 1: Client & Branch Info* (`Customer`, `Branch`, `Branch Code`, `Client SPOC`, `Contact`)
    - *Card 2: Quotation Details* (`Quotation No.`, `Quoted Amount`, `Validity`, `Quotation Status`)
    - *Card 3: Approval & PO Details* (`Approval Status`, `Approved Amount`, `PO No.`, `PO Amount`)
    - *Card 4: Work Execution* (`Assigned To`, `Site Visit Date`, `Planned Date`, `Completion Date`, `WCR Status: Yes/No`, `Vendor/Technician`, `Actual Expense`)
    - *Card 5: Billing & Collection Summary* (`Invoice No.`, `Consolidated Invoice` toggle switch, `Invoice Amount`, `Received Amount`, `UTR/Reference`, and highlighted green bottom banner `Balance Amount: ₹0`).

### Screen D: Work Execution Kanban & Consolidated Billing Workspace
- **Dark/Slate Pro Workspace Mode Support (or High-Contrast Operational View):**
  - **Left/Main Section (`Field Work Execution` Kanban Board):**
    - 4 Stage Columns: `Not Started`, `Scheduled`, `In Progress`, and `Completed (WCR Verified)`.
    - Each Job Card displays: `Master ID` (`REN-26001`), `Service Type` badge (`AC / HVAC`, `ATM Maintenance`), `Assigned Technician` with avatar, `Site Visit Date`, `Planned Date`, `Actual Expense` (`₹12,500`), and `WCR Status: Verified` emerald badge.
  - **Right Panel (`Create Consolidated Invoice & Record Payment` Modal/Drawer):**
    - Multi-select tag picker for `Select Job Master IDs` (e.g., `[REN-26001] AC / HVAC` + `[REN-26004] ATM Maintenance`).
    - Input for shared `Invoice Number` (e.g., `INV-2026-089`).
    - Auto-calculated `Total Invoice Amount` card showing the sum and breakdown (`₹20,900` = `₹12,500 + ₹8,400`).
    - Inputs for `Received Amount`, `Payment Mode` dropdown (`NEFT/RTGS`, `IMPS`, `UPI`, `Cheque`), and `UTR / Reference Number` (`UTIB00012345678`).
    - Live green status bar: `Balance Amount: ₹0.00 • Fully paid` + primary action button `Generate & Record`.

---

## 3. Role-Based Access Control (RBAC) & Authentication Specification

The CRM must implement a complete Role-Based Authentication flow with 4 operational roles, pre-configured demo accounts, a 1-click Role Switcher in the sidebar footer (for seamless client presentation), and strict permission guards:

| Role Name | Role Code | Demo Login Email / ID | Default Landing Page | Allowed Modules & Permissions | Restricted / Read-Only Fields |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Super Admin / Director** | `SUPER_ADMIN` | `admin@renoworld.in` (Pass: `Reno@2026`) | `Management Dashboard` | **Full Access (All 9 Modules):** Create/Edit/Delete across Master Register, Quotations, Approvals/PO, Work Execution, Invoices, Payments, Customer Master, Excel Import/Export, and Job Closure. | Only system formula fields (`Master ID`, `Balance Amount`, `Final Status`) are read-only. |
| **Operations Manager** | `OPS_MANAGER` | `ops@renoworld.in` (Pass: `Reno@2026`) | `Master Register` | **Operations & Commercials:** Create new jobs (`Master ID`), manage `Customer & Branch Master`, create/update `Quotations`, record `Approvals & POs`, assign `Work Execution` technicians, and view `Management Dashboard`. | Cannot record or modify `Payments / UTR` or delete issued `Invoices` (View-only on Billing & Payments). |
| **Field Engineer / Supervisor** | `FIELD_ENGINEER` | `engineer@renoworld.in` (Pass: `Reno@2026`) | `Work Execution & WCR` | **Site Execution & WCR Only:** View assigned jobs in `Work Execution` Kanban/Table, update `Site Visit Date`, `Planned Date`, `Work Status` (`Not Started` → `In Progress` → `Completed`), toggle `WCR Status` (`Yes`/`No`), enter `Vendor/Technician` and `Actual Expense`. | Cannot view executive financial totals (`Quotation Value`, `Invoice Value`), cannot edit Quotations, POs, Invoices, or Payments. |
| **Accounts & Billing Officer** | `ACCOUNTS` | `accounts@renoworld.in` (Pass: `Reno@2026`) | `Invoices & Billing` | **Billing, Collection & Reconciliation:** View completed jobs (`WCR Status = Yes`), generate single or **Consolidated Multi-Job Invoices**, record `Payments` (`Amount Received`, `Mode`, `UTR/Reference`, `Payment Status`), and view financial KPIs. | Cannot alter technical `Requirement`, `Site Visit Date`, or `Work Status`. |

---

## 4. Core Business Rules (Extracted from Client Excel Architecture)

Every feature in the web application must strictly enforce these 8 operational rules from `Renoworld_Blank_Excel_CRM_Template.xlsx`:

1. **Automated Master ID Generation:** Every new job logged in the **Master Register** automatically generates a unique, immutable `Master ID` based on the job `Date` using the Excel logic `=IF(B2="","","REN-"&TEXT(B2,"YY")&TEXT(COUNTIF($B$2:B2,">="&DATE(YEAR(B2),1,1)),"0000"))` (e.g., `REN-260001` / `REN-26001` for the first job of 2026, incrementing sequentially within that calendar year).
2. **Single Source of Truth (`Master ID` Relational Spine):** The same `Master ID` links records across **Quotations**, **Approvals & POs**, **Work Execution**, **Invoices**, and **Payments**. Selecting a `Master ID` in any module automatically populates the linked `Customer`, `Branch`, `Branch Code`, `City/State`, `Client SPOC`, and `Contact` fields (replacing Excel's `XLOOKUP` formulas).
3. **Separate Official Document Numbers:** Official `Quotation No.`, `PO No.`, and `Invoice No.` remain distinct business identifiers separate from the internal `Master ID`.
4. **Instant 360° Master ID Search & Inspector:** Typing or selecting any `Master ID` in the global command bar (`Cmd/Ctrl + K`), clicking a row in the Master Register, or using the Search Dashboard opens the complete 22-field lifecycle summary across all stages.
5. **Executive Management Dashboard:** Real-time aggregation of job counts (`Total Jobs`, `Open Jobs`, `Closed Jobs`), financial pipeline totals (`Quotation Value`, `Approved Value`, `Invoice Value`, `Received Value`, `Outstanding Balance`), and live job counts across all 12 lifecycle statuses.
6. **Protected Computed Fields (Zero Manual Overwrite):** Computed fields—specifically `Master ID` (Col A), `Balance Amount` (Col AG: `MAX(0, Invoice Amount - Received Amount)`), and `Final Status` (Col AI: `Open` vs. `Closed`)—are calculated automatically by the system and cannot be manually typed over.
7. **Consolidated Multi-Job Invoicing:** A single official `Invoice No.` can cover multiple `Master ID` jobs for a client. In the database and UI, a consolidated invoice creates one invoice row per `Master ID` sharing the same `Invoice No.` with `Consolidated Invoice? = Yes`.
8. **Clean Slate & 11-Sheet Excel Import/Export:** Includes a 1-click switcher between **Sample Renoworld Demo Data** (for showcasing) and **Blank Production Mode**, plus 1-click `.xlsx` export/import matching all 11 sheets of `Renoworld_Blank_Excel_CRM_Template.xlsx`.

---

## 5. Master Enumerations & Dropdown Lists (`Lists` Sheet Specification)

Use these exact enumeration values across database constraints, TypeScript types, and UI dropdowns/badges:

| Enumeration Category | Allowed Values (Exact Match from `Lists` Sheet) | UI Badge Color Mapping |
| :--- | :--- | :--- |
| **Current Status** (`status`) | `New`, `Quotation Sent`, `Approval Pending`, `Approved`, `PO Received`, `Work In Progress`, `Completed`, `Invoice Raised`, `Part Payment`, `Payment Received`, `Closed`, `Cancelled` | Slate (`New`), Blue (`Quotation Sent`, `PO Received`), Amber (`Approval Pending`, `Part Payment`), Indigo (`Work In Progress`), Teal (`Approved`, `Completed`, `Invoice Raised`), Emerald (`Payment Received`, `Closed`), Rose (`Cancelled`) |
| **Priority** (`priority`) | `Low`, `Medium`, `High`, `Urgent` | Slate (`Low`), Amber (`Medium`, `High`), Rose/Red (`Urgent`) |
| **Service Type** (`service_type`) | `Interior & Fit Out`, `Repair & Maintenance`, `Electrical`, `AC / HVAC`, `Civil`, `Plumbing`, `Carpentry`, `Facility Management`, `ATM Maintenance`, `Security`, `Other` | Category-tinted pill badges matching the mockups |
| **Quotation Status** (`quotation_status`) | `Draft`, `Sent`, `Revised`, `Accepted`, `Rejected`, `Expired` | Slate (`Draft`), Blue (`Sent`, `Revised`), Emerald (`Accepted`), Rose (`Rejected`, `Expired`) |
| **Approval Status** (`approval_status`) | `Pending`, `Approved`, `Rejected`, `Not Required` | Amber (`Pending`), Emerald (`Approved`), Rose (`Rejected`), Slate (`Not Required`) |
| **PO Status** (`po_status`) | `Pending`, `Received`, `Not Required` | Amber (`Pending`), Emerald (`Received`), Slate (`Not Required`) |
| **Work Status** (`work_status`) | `Not Started`, `Scheduled`, `In Progress`, `Completed`, `On Hold`, `Cancelled` | Slate (`Not Started`), Blue (`Scheduled`), Indigo (`In Progress`), Emerald (`Completed`), Amber (`On Hold`), Rose (`Cancelled`) |
| **WCR Status** (`wcr_status`) | `Yes`, `No` | Emerald (`Yes` — Verified), Amber (`No`) |
| **Payment Status** (`payment_status`) | `Not Due`, `Pending`, `Part Received`, `Received`, `Overdue` | Slate (`Not Due`), Amber (`Pending`, `Part Received`), Emerald (`Received`), Rose (`Overdue`) |
| **Consolidated Invoice?** (`is_consolidated`) | `Yes`, `No` | Indigo pill (`Yes`), Neutral (`No`) |
| **Final Status** (`final_status`) | `Open`, `Closed` | Blue (`Open`), Emerald (`Closed`) |

---

## 6. Complete Data Model & Field-by-Field Specification

### 6.1 Customer & Branch Master (`customers_branches` — Sheet 9: `Customer Master`, 12 Fields)

| Field Name | Database Column | Type | Required | Description & Validation |
| :--- | :--- | :--- | :--- | :--- |
| **Customer ID** | `customer_id` | `VARCHAR(20)` | PK, Auto | Format `CUST-0001` |
| **Customer Name** | `customer_name` | `VARCHAR(150)` | Yes | Corporate client name |
| **Branch Code** | `branch_code` | `VARCHAR(50)` | Yes | Unique branch code (e.g., `0001`, `MUM-02`) |
| **Branch Name** | `branch_name` | `VARCHAR(150)` | Yes | Physical branch or hub name |
| **Address** | `address` | `TEXT` | No | Full street address |
| **City** | `city` | `VARCHAR(80)` | Yes | City name |
| **State** | `state` | `VARCHAR(80)` | Yes | State name |
| **Client SPOC** | `client_spoc` | `VARCHAR(120)` | Yes | Single Point of Contact at branch |
| **Contact** | `contact_phone` | `VARCHAR(30)` | Yes | Phone/Mobile number of Client SPOC |
| **Email** | `email` | `VARCHAR(150)` | No | Official email address |
| **GSTIN** | `gstin` | `VARCHAR(15)` | No | 15-character GST Identification Number |
| **Remarks** | `remarks` | `TEXT` | No | Client-specific notes |

### 6.2 Master Register (`jobs_master_register` — Sheet 2: `Master Register`, All 36 Columns)

| Col # | Excel Header | DB Column | Type | Source / Computation Rule |
| :--- | :--- | :--- | :--- | :--- |
| 1 (A) | **Master ID** | `master_id` | `VARCHAR(20)` PK | **Auto-generated:** `REN-{YY}{0001}` (or `REN-{YY}{001}`) based on `job_date` year sequence |
| 2 (B) | **Date** | `job_date` | `DATE` | Required. Defaults to today; triggers `master_id` generation |
| 3 (C) | **Customer** | `customer_name` | `VARCHAR(150)` | Selected from `customers_branches` |
| 4 (D) | **Branch** | `branch_name` | `VARCHAR(150)` | Selected from `customers_branches` |
| 5 (E) | **Branch Code** | `branch_code` | `VARCHAR(50)` | Auto-filled from selected Branch |
| 6 (F) | **City/State** | `city_state` | `VARCHAR(160)` | Auto-filled as `{city}, {state}` from Branch |
| 7 (G) | **Service Type** | `service_type` | `ENUM` | From `Service Type` list (11 options) |
| 8 (H) | **Requirement / Job Description** | `requirement` | `TEXT` | Detailed scope of work / ticket description |
| 9 (I) | **Priority** | `priority` | `ENUM` | `Low`, `Medium`, `High`, `Urgent` |
| 10 (J) | **Assigned To** | `assigned_to` | `VARCHAR(120)` | Internal coordinator / engineer name |
| 11 (K) | **Client SPOC** | `client_spoc` | `VARCHAR(120)` | Auto-filled from Branch (editable per job) |
| 12 (L) | **Contact** | `contact_phone` | `VARCHAR(30)` | Auto-filled from Branch SPOC phone |
| 13 (M) | **Current Status** | `current_status` | `ENUM` | From `Status` list (12 lifecycle stages) |
| 14 (N) | **Quotation No.** | `quotation_no` | `VARCHAR(50)` | Synced from `quotations` module |
| 15 (O) | **Quotation Date** | `quotation_date` | `DATE` | Synced from `quotations` module |
| 16 (P) | **Quotation Amount** | `quotation_amount` | `DECIMAL(12,2)` | Synced from `quotations.quoted_amount` (INR `₹`) |
| 17 (Q) | **Approval Status** | `approval_status` | `ENUM` | `Pending`, `Approved`, `Rejected`, `Not Required` |
| 18 (R) | **Approved Amount** | `approved_amount` | `DECIMAL(12,2)` | Synced from `approvals_pos` (INR `₹`) |
| 19 (S) | **Approval Date** | `approval_date` | `DATE` | Synced from `approvals_pos` |
| 20 (T) | **PO No.** | `po_no` | `VARCHAR(60)` | Official Client Purchase Order number |
| 21 (U) | **PO Date** | `po_date` | `DATE` | Purchase Order date |
| 22 (V) | **PO Amount** | `po_amount` | `DECIMAL(12,2)` | Purchase Order value (INR `₹`) |
| 23 (W) | **Work Status** | `work_status` | `ENUM` | `Not Started`, `Scheduled`, `In Progress`, `Completed`, `On Hold`, `Cancelled` |
| 24 (X) | **Planned Date** | `planned_date` | `DATE` | Target completion date |
| 25 (Y) | **Completion Date** | `completion_date` | `DATE` | Actual site completion date |
| 26 (Z) | **WCR Status** | `wcr_status` | `ENUM` | `Yes` / `No` (Work Completion Report signed by client) |
| 27 (AA) | **Invoice No.** | `invoice_no` | `VARCHAR(60)` | Official Tax Invoice number |
| 28 (AB) | **Invoice Date** | `invoice_date` | `DATE` | Tax Invoice date |
| 29 (AC) | **Invoice Amount** | `invoice_amount` | `DECIMAL(12,2)` | Billed amount for this `Master ID` (INR `₹`) |
| 30 (AD) | **Received Amount** | `received_amount` | `DECIMAL(12,2)` | Cumulative payments received for this `Master ID` (INR `₹`) |
| 31 (AE) | **Payment Date** | `payment_date` | `DATE` | Latest payment receipt date |
| 32 (AF) | **Payment Status** | `payment_status` | `ENUM` | `Not Due`, `Pending`, `Part Received`, `Received`, `Overdue` |
| 33 (AG) | **Balance Amount** | `balance_amount` | `DECIMAL(12,2)` | **Computed Formula:** `MAX(0, invoice_amount - COALESCE(received_amount, 0))` |
| 34 (AH) | **Closure Date** | `closure_date` | `DATE` | Date when job is formally closed |
| 35 (AI) | **Final Status** | `final_status` | `ENUM` | **Computed Formula:** `Closed` if `current_status = 'Closed'` or `closure_date IS NOT NULL`, else `Open` |
| 36 (AJ) | **Remarks** | `remarks` | `TEXT` | General job remarks and audit notes |

### 6.3 Supporting Lifecycle Tables (Synced 1-to-1 or 1-to-Many with `Master Register`)
- **Sheet 4 — `Quotation` (`quotations`):** `Master ID`, `Quotation No.`, `Quotation Date`, `Customer` (auto-lookup), `Branch` (auto-lookup), `Description`, `Quoted Amount`, `Quotation Status`, `Validity`, `Remarks`.
- **Sheet 5 — `Approval & PO` (`approvals_pos`):** `Master ID`, `Approval Status`, `Approved Amount`, `Approval Date`, `PO No.`, `PO Date`, `PO Amount`, `PO Status`, `Remarks`.
- **Sheet 6 — `Work Execution` (`work_executions`):** `Master ID`, `Assigned To`, `Site Visit Date`, `Planned Date`, `Work Status`, `Completion Date`, `WCR Status`, `Vendor/Technician`, `Actual Expense`, `Remarks`.
- **Sheet 7 — `Invoice` (`invoices`):** `Invoice No.`, `Master ID`, `Invoice Date`, `Customer` (auto-lookup), `Branch` (auto-lookup), `Invoice Amount`, `Invoice Status`, `Consolidated Invoice?` (`Yes`/`No`), `Remarks`.
- **Sheet 8 — `Payment` (`payments`):** `Master ID`, `Invoice No.`, `Payment Date`, `Amount Received`, `Mode` (`NEFT/RTGS`, `IMPS`, `UPI`, `Cheque`), `UTR/Reference`, `Payment Status`, `Remarks`.
- **Sheet 1 — `Search Dashboard` (`Master ID Lifecycle Lookup`):** Instant `XLOOKUP` equivalent displaying the 22 key fields for any entered `Master ID`: `Customer`, `Branch`, `Service Type`, `Requirement`, `Priority`, `Assigned To`, `Current Status`, `Quotation No.`, `Quotation Amount`, `Approval Status`, `Approved Amount`, `PO No.`, `PO Amount`, `Work Status`, `Completion Date`, `Invoice No.`, `Invoice Amount`, `Received Amount`, `Payment Status`, `Balance Amount`, `Closure Date`, `Final Status`.

---

## 7. 4-Phase Antigravity Build Roadmap (Why & How to Run)

Building a 9-module enterprise CRM in a single prompt often causes AI coding agents to truncate components or use placeholder tables. **Run this project in 4 distinct, sequential phases.** Wait for Antigravity to finish and preview each phase before sending the next phase prompt.

| Phase | Milestone Name | Scope & Deliverables | Verification Check Before Next Phase |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **UI/UX Design System, Role-Based Login & Core Visual Shell** | Split-screen Role-Based Login page, Sidebar navigation, Topbar with `Cmd+K` search trigger, Executive Management Dashboard (8 KPI cards + 12-stage pipeline + Recent Active Jobs table), and Slide-Over 360° Master ID Inspector Drawer UI matching the 4 mockups. | Confirm Login page, Sidebar, 8 KPI cards (with amber `Outstanding Balance` card), and 360° Slide-Over Drawer open and match the mockups. |
| **Phase 2** | **Core Data Engine, 36-Column Master Register, Auto-ID & 360° Lookup** | Central state store + local persistence, all 9 `Lists` enumerations, Customer & Branch Master CRUD (with auto-lookup), New Job Modal with automatic `REN-YYXXXX` ID generation, reactive `Balance Amount` & `Final Status` formulas, full 36-column Master Register table with filters, and live Master ID Search Dashboard. | Create a new job and verify `REN-26xxx` generates automatically, Branch details auto-fill, and searching the `Master ID` populates all 22 fields. |
| **Phase 3** | **Lifecycle Modules, Work Execution Kanban & Consolidated Invoicing** | Dedicated interactive modules for `Quotations`, `Approvals & POs`, `Work Execution & WCR` (with Kanban Board + Table toggle, WCR Verified badge, Vendor & Actual Expense fields), `Invoices & Billing` (including the **Consolidated Multi-Job Invoice Builder**), and `Payments & Collections` (UTR ledger + automatic status sync back to Master Register). | Move a job through Quotation → Approval/PO → Work Execution (Kanban) → Consolidated Invoice → Payment, and verify `Balance Amount` drops to `₹0` and status updates automatically. |
| **Phase 4** | **RBAC Enforcement, 11-Sheet Excel Import/Export & Production Polish** | Enforce route and field permissions for the 4 roles (`Super Admin`, `Operations Manager`, `Field Engineer`, `Accounts & Billing`), add sidebar quick Role Switcher + Blank/Demo Data toggle, and implement 1-click `.xlsx` Export & Import matching all 11 sheets of `Renoworld_Blank_Excel_CRM_Template.xlsx`. | Test switching between all 4 roles to verify field locks, and test exporting the database to a multi-sheet `.xlsx` workbook. |

---

## 8. Sequential Copy-Paste Prompts for Antigravity

Upload this file (`RENOWORLD_CRM_ANTIGRAVITY_PROJECT.md`) and the 4 UI mockup images to Antigravity, then send **Prompt 1** first. Only send **Prompt 2**, **Prompt 3**, and **Prompt 4** as each previous phase completes.

### PHASE 1 PROMPT — Copy & Paste into Antigravity First
```text
We are building the "RENOWORLD ENTERPRISES CRM" web application based on the attached `RENOWORLD_CRM_ANTIGRAVITY_PROJECT.md` specification and the 4 UI mockup images.

IMPORTANT: Do NOT try to build the entire backend or all 9 modules at once. We are executing this in 4 strict phases so the quality is 100% production-grade.

Right now, execute ONLY PHASE 1: UI/UX Design System, Role-Based Login Screen & Core Visual Shell.
1. Set up the project with a clean, ultra-minimal SaaS design system inspired by Linear, Stripe, and Attio (#F8FAFC canvas background, #FFFFFF cards with 1px #E2E8F0 borders, #0F172A deep slate navy primary buttons/active states, Inter for UI typography, and JetBrains Mono with tabular-nums for all Master IDs and INR ₹ currency amounts formatted in en-IN).
2. Build Screen A: The Split-Screen "Role-Based Login & Workspace Access Portal" matching the Login mockup:
   - Left half (#0F172A navy): RENOWORLD ENTERPRISES architectural branding, tagline "B2B Facility Management, Interior Fit-Out & Multi-Branch Operations CRM", and glassmorphic live telemetry card (148 Active Jobs, 100% WCR Traceability, Multi-Branch Master ID Engine).
   - Right half (#F8FAFC): Clean login card with Email/Employee ID, Password, and the 2x2 "Quick Role Selector / Access Tier" grid (1. Super Admin, 2. Operations Manager, 3. Field Engineer, 4. Accounts & Billing) that pre-fills credentials and logs the user into the workspace.
3. Build the App Shell (Left Sidebar with all 9 navigation items + bottom active Role Switcher, and Top Header with the Global "Search Master ID e.g. REN-26001..." bar).
4. Build Screen B: The "Management Dashboard" matching the Dashboard mockup:
   - 8 KPI cards in a 2x4 grid: Total Jobs, Open Jobs, Closed Jobs, Quotation Value, Approved Value, Invoice Value, Received Value, and Outstanding Balance (highlighted in warm amber #FEF3C7 / #F59E0B).
   - 12-Stage Pipeline Status breakdown bar (New, Quotation Sent, Approval Pending, Approved, PO Received, Work In Progress, Completed, Invoice Raised, Part Payment, Payment Received, Closed, Cancelled).
   - Recent Active Jobs table with Pipeline Status chevron badges, Service Type pills, and Priority pills.
5. Build the UI of the "Master ID 360° Lifecycle Inspector" right-hand slide-over drawer (with the 6-stage horizontal stepper and 5 bento cards: Client & Branch Info, Quotation Details, Approval & PO Details, Work Execution, and Billing & Collection Summary) so clicking any job row on the dashboard opens this drawer smoothly.

Stop after Phase 1 is complete and verified.
```

### PHASE 2 PROMPT — Copy & Paste After Phase 1 Works
```text
Phase 1 looks great. Now execute PHASE 2: Core Data Engine, 36-Column Master Register, Auto-ID & 360° Lookup (refer to Sections 4, 5, and 6 of `RENOWORLD_CRM_ANTIGRAVITY_PROJECT.md`).

1. Build the centralized reactive data store (with localStorage/database persistence and realistic pre-loaded Renoworld Enterprises demo records across HDFC Bank, SBI, Titan, and ICICI branches).
2. Implement all 9 exact dropdown enumerations from Section 5 (`Current Status`, `Priority`, `Service Type` [all 11 types], `Quotation Status`, `Approval Status`, `PO Status`, `Work Status`, `WCR Status`, `Payment Status`).
3. Build the "Clients & Branches" (`Customer Master`) module with all 12 fields (`Customer ID`, `Customer Name`, `Branch Code`, `Branch Name`, `Address`, `City`, `State`, `Client SPOC`, `Contact`, `Email`, `GSTIN`, `Remarks`) and Add/Edit modal.
4. Build the "Master Register" page matching the mockup:
   - Full 36-column support (with a sticky `Master ID` column, quick column-group filter tabs [All 36 Columns, Client & Site, Quotation & PO, Work & WCR, Invoice & Payment], search bar, and multi-select filters for Status, Priority, and Service Type).
   - "New Job" creation modal that enforces Rule 1 & Rule 2: entering the Job `Date` automatically generates the sequential `Master ID` (`REN-26001`, `REN-26002`...), and selecting a Customer & Branch automatically populates `Branch Code`, `City/State`, `Client SPOC`, and `Contact`.
   - Enforce Rule 6: `Balance Amount` is strictly computed as `MAX(0, Invoice Amount - Received Amount)` and `Final Status` is strictly computed as `Open` or `Closed`.
5. Build the dedicated "Master ID Lifecycle Lookup" (`Search Dashboard`) page AND wire the Global Topbar Search (`Cmd/Ctrl + K`) and 360° Slide-Over Drawer to live state so selecting or typing any `Master ID` displays all 22 lifecycle fields in real time and allows inline stage updates.
```

### PHASE 3 PROMPT — Copy & Paste After Phase 2 Works
```text
Now execute PHASE 3: Lifecycle Modules, Work Execution Kanban & Consolidated Invoicing (refer to Sections 2, 4, and 6 of `RENOWORLD_CRM_ANTIGRAVITY_PROJECT.md`).

Build and wire the 5 operational lifecycle modules so every create/edit action automatically syncs back to the linked `Master ID` in the Master Register and updates the Dashboard KPIs:
1. `Quotations` Module: Table + Add/Edit Quotation modal (`Master ID` selector auto-filling Customer & Branch, `Quotation No.`, `Quotation Date`, `Description`, `Quoted Amount`, `Quotation Status`, `Validity`, `Remarks`). Saving a sent quotation automatically updates the job's `Current Status` to `Quotation Sent`.
2. `Approvals & POs` Module: Table + modal for `Approval Status`, `Approved Amount`, `Approval Date`, `PO No.`, `PO Date`, `PO Amount`, `PO Status`, and `Remarks`. Auto-advances `Current Status` to `Approved` or `PO Received`.
3. `Work Execution & WCR` Workspace (matching Screen D mockup):
   - Toggle between the 4-column **Field Work Execution Kanban Board** (`Not Started`, `Scheduled`, `In Progress`, `Completed (WCR Verified)`) and the 10-column Table view.
   - Cards and edit drawer include `Assigned To`, `Site Visit Date`, `Planned Date`, `Work Status`, `Completion Date`, `WCR Status` (`Yes`/`No` Verified badge), `Vendor/Technician`, `Actual Expense` (with live gross margin calculation against `Approved Amount`), and `Remarks`.
4. `Invoices & Billing` Module + **Consolidated Multi-Job Invoice Builder** (matching Screen D right panel):
   - Supports single-job invoicing AND Consolidated Multi-Job Invoicing (Rule 7): user can select multiple completed `Master ID` jobs (`REN-26001`, `REN-26004`), enter one shared `Invoice No.`, see the live summed `Total Invoice Amount`, and optionally record immediate payment (`Received Amount`, `Payment Mode`, `UTR/Reference`). This creates one invoice row per selected `Master ID` with `Consolidated Invoice? = Yes` and updates each linked job in the Master Register.
5. `Payments & Collections` Module: Full payment ledger tracking `Master ID`, `Invoice No.`, `Payment Date`, `Amount Received`, `Mode` (`NEFT/RTGS`, `IMPS`, `UPI`, `Cheque`), `UTR/Reference`, `Payment Status`, and `Remarks`, automatically recalculating `Balance Amount` and setting `Current Status` to `Part Payment` or `Payment Received`.
```

### PHASE 4 PROMPT — Copy & Paste After Phase 3 Works
```text
Now execute PHASE 4: Role-Based Access Control (RBAC) Enforcement, 11-Sheet Excel Import/Export & Production Polish (refer to Sections 3, 4, and 7 of `RENOWORLD_CRM_ANTIGRAVITY_PROJECT.md`).

1. Enforce Role-Based Access Control (RBAC) across the entire application based on the active user's role (`SUPER_ADMIN`, `OPS_MANAGER`, `FIELD_ENGINEER`, `ACCOUNTS`):
   - `SUPER_ADMIN`: Full access to all 9 modules, financials, job closure, and data reset.
   - `OPS_MANAGER`: Can create/edit jobs, Customers/Branches, Quotations, Approvals/POs, and assign Work Execution; read-only on Invoices and Payments.
   - `FIELD_ENGINEER`: Defaults to `Work Execution & WCR` workspace; can update Site Visit Date, Work Status, WCR Status (`Yes`/`No`), Vendor/Technician, and Actual Expense; commercial/billing modules and executive revenue KPIs are hidden or locked.
   - `ACCOUNTS`: Defaults to `Invoices & Billing` and `Payments & Collections`; can create single/consolidated invoices and record payments/UTRs; technical scope and site execution fields are read-only.
   - Keep a quick "Role Switcher" pill in the bottom-left sidebar so we can demonstrate all 4 roles during client walkthroughs without logging out, plus a "Logout to Portal" button.
2. Add a "Demo Data vs. Blank Production Mode" toggle in the top header or settings (Rule 8: allows clearing demo data to a clean slate or restoring demo data in 1 click).
3. Build the 1-Click Excel (`.xlsx`) Export & Import engine (`SheetJS` / `xlsx` or CSV bundle) that exports the live database into the exact 11-sheet structure of `Renoworld_Blank_Excel_CRM_Template.xlsx` (`Search Dashboard`, `Master Register`, `Lists`, `Quotation`, `Approval & PO`, `Work Execution`, `Invoice`, `Payment`, `Customer Master`, `Dashboard`, `Instructions`).
4. Run a final UI/UX polish pass: verify responsive layout, crisp empty states, toast notifications on every save/stage transition, and zero console or TypeScript errors.
```
