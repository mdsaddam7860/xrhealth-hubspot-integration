# op-integrationsXRHealth ↔ HubSpot ↔ NikoHealth Integration
A high-reliability Node.js middleware service designed to synchronize patient data between HubSpot CRM and NikoHealth. This integration ensures that patient records are updated in real-time via webhooks or via scheduled batch processing.

### 🚀 Key Features
- Hybrid Sync Model:

    - Webhook Listener: Real-time synchronization triggered by HubSpot property changes.

    - Scheduled Cron Job: A safety-net scheduler that runs every minute to ensure no data is missed.

- Intelligent Logic:

    - Automated creation of new patients in NikoHealth if no nikohealth_id exists.

    - Seamless updates to existing NikoHealth patient records.

    - Filters syncs based on HubSpot flags like sync_to_nikohealth and sync_completed.

- Security & Resilience:

    - AWS Secrets Manager: - Securely fetches sensitive API keys and client secrets at runtime.

    - Token Management: Built-in OAuth2 token manager with proactive refresh logic (2-minute buffer).

    - Retry Mechanism: Robust runWithRetry utility to handle transient API failures.
    

- Enterprise Logging: Integrated with Winston for structured logging and Slack for real-time error notifications.
--- 
### 📂 Project Structure
```Plaintext
XRHEALTH-HUBSPOT-INTEGRATION
├── logs/                   # System and error logs
├── src/
│   ├── configs/            # Client initializations (HubSpot & NikoHealth)
│   ├── controllers/        # Core business logic for synchronization
│   ├── scheduler/          # Cron job definitions (node-cron)
│   ├── services/
│   │   └── auth/           # OAuth2 Token and Access Management
│   ├── utils/              # AWS Secrets, Slack, Logger, and Retry helpers
│   ├── webhook/            # Express route handlers for HubSpot Webhooks
│   ├── app.js              # Express application setup
│   └── niko_health.js      # Main entry point & async initialization
├── .env                    # Local environment variables
└── package.json            # Project dependencies
```
--- 
### 🔁 Data Flow
####  1. Webhook-Triggered Sync (Real-time)
When a contact property is updated in HubSpot:

1. The webhookHandler receives the payload.

2. The service validates the isSyncEnabled flag.

3. processWebhook fetches full details from HubSpot using the objectId.

4. The system either creates or updates the patient in NikoHealth and writes the nikohealth_id back to HubSpot.

### 2. Scheduled Sync (Batch)
Every minute, the startScheduler triggers syncToNikohealth:

1. Fetches all HubSpot contacts matching specific criteria.

2. Iterates through contacts where sync_completed is false and sync_to_nikohealth is true.

3. Processes each record to ensure data parity.

### 🛠️ Installation & Setup
#### 1. Prerequisites
- Node.js: v18.0.0 or higher

- AWS CLI: Configured with permissions for Secrets Manager

### 2. Configuration
Create a .env file in the root directory:

```Code snippet
PORT=8080
AWS_REGION=us-east-1
AWS_SECRET_NAME=your/secret/path
```

### 3. Execution
```bash
# Install dependencies
npm install

# Start the application
npm start
```
--- 
## 🧪 API Endpoints

| Method | Endpoint               | Description                     |
|--------|------------------------|---------------------------------|
| GET    | `/health`              | Service health check endpoint   |
| POST   | `/nikohealth/webhook`  | HubSpot webhook listener        |

---
### 🛡️ Error Handling
The service implements a Fire-and-Forget async initialization strategy. If a critical component (like AWS Secrets or HubSpot Client) fails to initialize, the system logs a critical error but attempts to remain operational for other healthy modules.

---

## 👨‍💻 Author
**Mohammad Saddam**
*Integration & Backend Engineer*

* **Portfolio:** [mohammad-saddam.vercel.app]()
* **GitHub:** [@mdsaddam7860](https://github.com/mdsaddam7860/xrhealth-hubspot-integration.git)
* **Expertise:** Node.js • API Architecture • AWS Cloud • Automation