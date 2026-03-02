# System Design: XRHealth ↔ HubSpot ↔ NikoHealth Integration

This document outlines the architectural design, data flow, and infrastructure components of the integration middleware used to synchronize patient data between HubSpot and NikoHealth.

---

## 1. High-Level Architecture

The system is a middleware service built on **Node.js (ESM)**. It acts as an orchestration layer that handles real-time webhooks and scheduled batch processes to ensure data parity across CRM and Health platforms.



### Core Components
* **Express Server:** Handles incoming HubSpot webhooks and health checks.
* **Sync Controllers:** Contains the business logic for fetching HubSpot contacts and processing updates.
* **Token Manager:** Manages OAuth2 authentication for NikoHealth, including proactive token refreshing.
* **Scheduler:** A `node-cron` driven task that runs every minute to catch any records missed by webhooks.
* **AWS Secrets Manager:** Centralized storage for sensitive API keys and client secrets.

---

## 2. Data Flow Logic

### A. Real-Time Webhook Flow
1.  **Event:** A property change in HubSpot triggers a `POST` request to `/nikohealth/webhook`.
2.  **Validation:** The `webhookHandler` validates the payload and checks the `sync_to_nikohealth` flag.
3.  **Processing:** If enabled, the system retrieves full contact details and determines if a `create` or `update` operation is required in NikoHealth.
4.  **Feedback:** Upon success, the HubSpot record is updated with the `nikohealth_id` and the `sync_completed` status is set to true.

### B. Scheduled Batch Flow (Fail-Safe)
1.  **Trigger:** `node-cron` initiates the sync every minute.
2.  **Query:** The system fetches contacts from HubSpot where `sync_completed` is false.
3.  **Iteration:** Each contact is passed through the `processWebhook` logic to ensure no patient data remains out of sync.

---

## 3. Resilience & Reliability

### Idempotency
To prevent duplicate patient records in NikoHealth, the system:
* Stores the `nikohealth_id` in HubSpot.
* Checks for the existence of this ID before initiating a `create` call.

### Retry Strategy
The `runWithRetry` utility is utilized for HubSpot updates to handle transient network issues or API rate limiting.

### Authentication Lifecycle
The `TokenManager` prevents API failures by:
* Calculating token expiry with an `EXPIRY_BUFFER_MS` (2 minutes).
* Using a `refreshPromise` to prevent multiple simultaneous token refresh calls.

---

## 4. Monitoring & Observability

* **Structured Logging:** Uses `winston` for localized logging with severity levels (info, warn, error).
* **Error Notifications:** Integrated with **Slack** to provide real-time alerts for critical failures.
* **Health Endpoint:** A `/health` GET endpoint allows infrastructure monitoring tools to verify service availability.

---

## 5. Security Architecture

* **Secret Management:** No API keys are stored in the codebase or standard environment variables. They are fetched dynamically from **AWS Secrets Manager** during the `initAsync` phase.
* **Data Masking:** Sensitive configuration values are masked in system logs to prevent credential leakage.
* **TLS Encryption:** All external communication with HubSpot and NikoHealth APIs is conducted over HTTPS.

---

## 6. Entity Mapping

| Identity Field | HubSpot Property | NikoHealth Field |
| :--- | :--- | :--- |
| Primary Key | `objectId` | `PatientId` / `nikohealth_id` |
| Sync Flag | `sync_to_nikohealth` | N/A (Filter) |
| Completion Status | `sync_completed` | N/A (Filter) |

---
**Author:** Mohammad Saddam
**Role:** Integration & Backend developer
**Version:** 1.0.0  
**Last Updated:** March 2026

## 🔗 Repository
**GitHub:** [https://github.com/mdsaddam7860/xrhealth-hubspot-integration](https://github.com/mdsaddam7860/xrhealth-hubspot-integration.git)