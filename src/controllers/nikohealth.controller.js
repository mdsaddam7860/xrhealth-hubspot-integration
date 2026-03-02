import {
  getHubspotContacts,
  logger,
  fetchToken,
  processWebhook,
  updateHUbspotSyncComplete,
  runWithRetry,
} from "../index.js";

/**
 * Sync contacts from HubSpot to patients in NikoHealth
 * @return {undefined} No return value
 */ // 🔹 Small helper to normalize HubSpot boolean values
const toBool = (value) => value === "true";

async function syncToNikohealth() {
  // const token = await fetchToken();
  // logger.info(`Token: ${token}`);
  try {
    // 1️⃣ Fetch contacts from HubSpot
    const hubspotContacts = await getHubspotContacts();
    logger.info(`Fetched ${hubspotContacts.length} contacts from HubSpot`);

    // 2️⃣ Loop through each contact
    for (const contact of hubspotContacts) {
      try {
        // 3️⃣ Convert HubSpot string values → real booleans
        const syncCompleted = toBool(contact.properties?.sync_completed);
        const syncToNH = toBool(contact.properties?.sync_to_nikohealth);

        // logger.info(`Sync completed: ${syncCompleted} : ${syncToNH}`);

        // 4️⃣ Sync only when:
        // - sync_completed is false
        // - sync_to_nikohealth is true
        if (!syncCompleted && syncToNH) {
          logger.info(`Syncing contact to NikoHealth: ${contact.id}`);

          await processWebhook(contact);
        }
      } catch (error) {
        logger.error(
          `Error syncing contact ${contact.id} to NikoHealth: `,
          error.response?.data || error
        );
        const updateContact = await runWithRetry(() =>
          updateHUbspotSyncComplete(contact.id)
        );
        logger.info(`➡️ sync flag updated: ${JSON.stringify(updateContact)}`);
      }
    }
  } catch (error) {
    logger.error("Error syncing to Nikohealth:", error);
  }
}

export { syncToNikohealth };
