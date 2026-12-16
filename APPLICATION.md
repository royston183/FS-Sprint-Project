# FX Structure

- **Project name:** FX Structure
- **Slug:** fx-structure
- **Target folder:** C:\Users\FSL072 ROYSTON DSOUZ\Desktop\FS Sprint Project\fx-structure
- **Reference project:** C:\Users\FSL072 ROYSTON DSOUZ\Desktop\FS Sprint Project
- **Application type:** FE + BE + DB (`docs/stack-and-structure.md`)
- **UI template:** Tile theme
- **System:** DS4_100_NIIF (DS4 / client 100)
- **Template:** SAP Standalone Application @ f36965f
- **Requested by:** Royston Dsouza
- **Started:** 2026-12-16 12:16
<!-- fs-sprint:begin status -->
- **Status:** Started
<!-- fs-sprint:end status -->

Status is one of: Started · UI approved · SAP connected · Live-checked · Handed over · Retired. What each one needs
is in `docs/application-status.md`.

## Purpose

# FX Structure – Application Purpose

## Purpose

FX Structure is a centralized Foreign Exchange (FX) and Treasury Management application designed to streamline the end-to-end FX deal lifecycle across Front Office, Mid Office and Back Office operations, along with a common Reporting section.

The application will provide a unified workspace for managing Business Unit hedge requests, deal approvals, 360T integration, deal confirmations, settlements, terminations, MTM valuations and payment monitoring.

## Modules and Screens

### 1. Front Office
Responsible for initiating, approving and confirming business unit hedge requests.

- BU Request Screen
- Deal Approver
- BU Request Confirmation

### 2. Mid Office
Responsible for trade execution coordination, deal verification, confirmations and settlement processing.

- Send Request to 360T
- Forward Deal Confirmation
- Termination Confirmation
- MO Monitor
- Forward Settlement
- Forward Settlement Confirmation

### 3. Back Office
Responsible for deal creation, bank settlements, transaction corrections, valuations and payment processing.

- Bank Settlement
- Deal Creation
- Forward Error Correction
- Termination
- MTM
- Payment Monitor

### 4. Reporting
Provides centralized visibility into FX transactions, outstanding exposures, hedge positions and settlements.

- Open Forwards
- Open Hedge Requests
- Forward Dashboard
- Bankwise Settlement
- NOP (Net Open Position)
- Front Office Dashboard

## User Access

The application will support three role-based users:

| User ID | Password | Access |
|---|---|---|
| Front Office User | demo | Front Office & Reporting |
| Mid Office User | demo | Mid Office & Reporting |
| Back Office User | demo | Back Office & Reporting |

Each user will have a dedicated dashboard and left navigation panel displaying their authorized applications.

## Data Requirements

The application will eventually manage the following data:

- Business unit and company details
- Hedge requests and underlying exposures
- FX deal and transaction details
- Currency pairs, exchange rates and notional amounts
- Counterparty and bank details
- Deal dates, maturity dates and settlement dates
- 360T trade execution details
- Approval and confirmation statuses
- Termination and settlement details
- MTM valuations and payment information
- Outstanding positions and net open exposures
- Transaction lifecycle and audit history

## Technical and UI Reference

Reference application:

`C:\Users\FSL072 ROYSTON DSOUZ\Desktop\sod-mon`

The application must follow the existing reference project's technology stack, frameworks, libraries, architecture, folder structure, UI components, styling, themes and navigation patterns.

## Initial Development Scope

The current objective is to establish the main application framework, including authentication, role-based authorization, dashboards, sidebar navigation and independently routed placeholders for all 21 screens.

Each screen must be structured as an independent, reusable and maintainable sub-application that can be developed incrementally without impacting the main application.

Detailed business functionality, data models, transaction processing, SAP integration and 360T integration will be implemented in subsequent development phases.

The main application should serve as a scalable foundation for the complete FX Treasury Management ecosystem.

## Modules

| Module id | Kind | Title | Gallery items | Source | Service key | Status |
|---|---|---|---|---|---|---|
| | table / object / items / upload / report / dashboard | | e.g. D-form, F-amount, B-toast | sample data / `sap` / `app` | | sample data / connected / live-checked |

## Screens

| # | Screen | Gallery items | Fields (type) | Screenshots (light / dark) |
|---|---|---|---|---|
| 1 | | | | `records/worklog/<YYYY-MM>/evidence/<stem>/...png` |

## Approvals

<!-- fs-sprint:begin approvals -->
| Gate | What was shown | Answer (verbatim) | By | Date |
|---|---|---|---|---|
| UI | v001 screenshots + URL | | | |
| SAP writes (per module) | | | | |
<!-- fs-sprint:end approvals -->

An approval given only in chat is lost: it belongs in this table. A rejected version stays as a row ("Not approved",
then the feedback).

## SAP services

<!-- fs-sprint:begin sap-services -->
| Service key | Binding | Service path | Entity sets | Read / write | RAP objects (worklog) | Verdict |
|---|---|---|---|---|---|---|
| | ZFS_SB_<Entity>_O4_API | `/sap/opu/odata4/sap/<binding>/srvd_a2x/sap/<srvd>/0001/` | | | `records/worklog/<YYYY-MM>/<stem>.md` | TC-nnn: PASS / FAIL |
<!-- fs-sprint:end sap-services -->

RAP objects are listed in this app's worklog Object list. The services themselves are in `FrontEnd/src/config/services.json`
(paths only); the browser calls them through the SAP relay.

## Open questions

| # | Question | Answer | Answered on |
|---|---|---|---|
| 1 | | | |

## Status history

<!-- fs-sprint:begin status-history -->
| Date | Status | What happened | Evidence |
|---|---|---|---|
| 2026-12-16 | Started | Copied from the template @ f36965f | `records/worklog/2026-12/2026-12-16-1216-fx-structure-build.md` |
<!-- fs-sprint:end status-history -->

Stand-alone, every line here is also added to the template's `docs/application-log.md` (row and status history).

## Handover

- **Run:** `npm run install:all` · `npm run dev` · `npm run verify` · `npm run e2e` · `npm run test:live` (through the relay) · structure and stack: `docs/stack-and-structure.md`
- **Secrets:** come from the process environment (FS Sprint supplies them) or, when run stand-alone, from `.env.local`. Never write secrets into any other file.
- **Known limits:**
