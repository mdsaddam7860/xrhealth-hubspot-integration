import cron from "node-cron";
import { logger } from "../utils/logger.js";
import { syncToNikohealth } from "../controllers/nikohealth.controller.js";

let running = false;

function startScheduler() {
  logger.info("⏱️ Starting NikoHealth sync scheduler");
  cron.schedule("* * * * *", async () => {
    if (running) {
      logger.warn("⏭️ Previous sync still running, skipping");
      return;
    }

    running = true;
    logger.info("⏱️ NikoHealth sync started");

    try {
      await syncToNikohealth();
    } catch (err) {
      logger.error("❌ NikoHealth sync failed", err);
    } finally {
      running = false;
      logger.info("✅ NikoHealth sync finished");
    }
  });
}

export { startScheduler };
