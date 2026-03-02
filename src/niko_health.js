import "dotenv/config";
import { app } from "./app.js";
import secretManager, { secretsPromise } from "./utils/awsSecrets.js";
import { hubspotClientPromise } from "./configs/hubspot.config.js";
import { nikohealthAxios } from "./configs/niko_health.config.js";
import { logger } from "./utils/logger.js";
import { syncToNikohealth } from "./controllers/nikohealth.controller.js";
import { startScheduler } from "./scheduler/syncScheduler.js";

// Start the server
function init() {
  try {
    logger.info("🚀 Starting server...");

    const PORT = process.env.PORT || 8080;

    app
      .listen(process.env.PORT || 8080)
      .on("listening", () => {
        logger.info("🚀 Server started successfully");
        logger.info(`📡 Port: ${PORT}`);
        // logger.info(`🌐 Environment: ${process.env.NODE_ENV || "development"}`);
        logger.info(`⏰ Started at: ${new Date().toISOString()}`);
      })
      .on("error", (err) => {
        logger.error("❌ Failed to bind port", err);
        process.exit(1);
      });

    // Fire-and-forget async init
    initAsync();

    // setupGracefulShutdown();
  } catch (error) {
    logger.error("❌ Critical startup failure:", error);
  }
}
init();
startScheduler();

async function initAsync() {
  try {
    logger.info("🔄 Post-startup init");

    // / 1. Load secrets FIRST (required)
    try {
      await secretsPromise;
      logger.info("✅ AWS Secrets loaded successfully");
    } catch (error) {
      logger.error("❌ AWS Secrets failed to load:", error);
    }

    // 2. Log masked secrets for debugging
    const allSecrets = secretManager.getAll();
    const maskedSecrets = { ...allSecrets };

    const sensitiveKeys = [
      "HUBSPOT_PRIVATE_ACCESS_TOKEN",
      "NIKO_HEALTH_CLIENT_SECRET",
      "NIKO_HEALTH_CLIENT_ID",
      "SLACK_WEBHOOK_URL",
    ];

    sensitiveKeys.forEach((key) => {
      if (maskedSecrets[key]) {
        maskedSecrets[key] = "***" + maskedSecrets[key].slice(-4);
      }
    });

    logger.info(`Loaded secrets: ${JSON.stringify(maskedSecrets, null, 2)}`);

    // 3. Initialize HubSpot client
    try {
      await hubspotClientPromise;
      // logger.info("✅ HubSpot client initialized");
    } catch (hubspotError) {
      logger.error(
        "❌ HubSpot client failed to initialize:",
        hubspotError.message
      );
      logger.warn("⚠️ Continuing without HubSpot functionality");
    }

    try {
      await nikohealthAxios();
    } catch (error) {
      logger.warn("❌ NikoHealth client failed to initialize:", error?.message);
    }
  } catch (err) {
    logger.error("❌ Post-startup init failed", err);
  }
}
