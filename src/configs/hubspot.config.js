import axios from "axios";
import secretManager, { secretsPromise } from "../utils/awsSecrets.js";
import { logger } from "../utils/logger.js";

let hubspotAxios = null;

async function initializeHubspotClient() {
  // If already initialized, reuse it
  if (hubspotAxios) return hubspotAxios;

  try {
    // Ensure secrets are loaded
    await secretsPromise;

    const accessToken = secretManager.get("HUBSPOT_PRIVATE_ACCESS_TOKEN");

    if (!accessToken) {
      logger.error(
        "❌ HUBSPOT_PRIVATE_ACCESS_TOKEN not found in AWS Secrets Manager"
      );
      return null; // IMPORTANT: do not crash app
    }

    hubspotAxios = axios.create({
      baseURL: "https://api.hubapi.com/crm/v3/objects/",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      timeout: 10000,
    });

    logger.info("✅ HubSpot client initialized successfully");
    return hubspotAxios;
  } catch (error) {
    logger.error("❌ Failed to initialize HubSpot client", error);
    return null; // IMPORTANT: prevent EB health check failure
  }
}

let hubspotClientPromise = initializeHubspotClient();

// ✅ SAME export name
async function getHubspotClient() {
  if (!hubspotClientPromise) {
    hubspotClientPromise = initializeHubspotClient();
  }

  const client = await hubspotClientPromise;

  if (!client) {
    hubspotClientPromise = null;
  }

  return client;
}

export { hubspotAxios, getHubspotClient, hubspotClientPromise };
