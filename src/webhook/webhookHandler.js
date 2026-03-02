import {
  logger,
  fetchContactBasedOnObjectId,
  getAccessToken,
  createPatientInNikoHealth,
  updateHubspotNikohealthId,
  updatePatientInNikoHealth,
  updateHUbspotSyncComplete,
  runWithRetry,
  fetchToken,
} from "../index.js";

/**
 * Webhook handler for HubSpot to NikoHealth synchronization.
 * @param {Object} req - Express request object.
 * @param {Object} res - Express response object.
 * @returns {Promise<void>} - Promise that resolves when the webhook is processed successfully.
 */
async function webhookHandler(req, res) {
  const contact = req.body;

  res.status(200).json({
    status: "received",
    message: "Webhook received successfully",
  });
  // logger.info(
  //   `Webhook received contact details: ${JSON.stringify(contact[0])}`
  // );

  setImmediate(async () => {
    try {
      // Validate payload
      if (!Array.isArray(contact) || !contact[0]) {
        logger.error("❌ Invalid webhook payload:", contact);
        return;
      }

      const contactDetails = contact[0];
      logger.info(
        `✅ Webhook received for objectId: ${contactDetails.objectId} , fetching contact details...`
      );

      const propertyValue = contactDetails?.propertyValue;
      logger.info(`propertyValue: ${propertyValue}`);

      const isSyncEnabled =
        String(propertyValue).toLowerCase().trim() === "true";

      const objectId = contactDetails?.objectId || null;

      // if sync to nikohealth is yes then call processWebhook with object id

      if (isSyncEnabled && objectId) {
        // Based on objectId I need to retrieve the contact details, and check if sync_to_nikohealth is true
        const fetchContact = await fetchContactBasedOnObjectId(objectId);

        await processWebhook(fetchContact);
      }
    } catch (error) {
      logger.error("Webhook failed:", {
        message: error?.message,
        stack: error?.stack,
      });

      return;
    }
  });

  // setImmediate(async () => {
  //   try {
  //     // Validate payload
  //     if (!Array.isArray(contact) || !contact[0]) {
  //       logger.error("❌ Invalid webhook payload:", contact);
  //       return;
  //     }

  //     const contactDetails = contact[0];
  //     logger.info(
  //       `✅ Webhook received for objectId: ${contactDetails.objectId} , fetching contact details...`
  //     );

  //     const propertyValue = contactDetails?.propertyValue;
  //     logger.info(`propertyValue: ${propertyValue}`);

  //     const isSyncEnabled =
  //       String(propertyValue).toLowerCase().trim() === "true";

  //     const objectId = contactDetails?.objectId || null;

  //     // if sync to nikohealth is yes then call processWebhook with object id

  //     if (isSyncEnabled && objectId) {
  //       processWebhook(objectId);
  //     }

  //     // propertyValue.toLowerCase().trim() === true ||
  //     // propertyValue.toLowerCase().trim() === "true"
  //     if (isSyncEnabled && objectId) {
  //       // Based on objectId I need to retrieve the contact details, and check if sync_to_nikohealth is true
  //       const fetchContact = await fetchContactBasedOnObjectId(objectId);

  //       if (!fetchContact?.id) {
  //         logger.error(
  //           `❌ Error fetching Contact details for objectId: ${objectId}`
  //         );
  //         return;
  //       }

  //       logger.info(`➡️ contact detail Id: ${fetchContact.id}`);
  //       logger.info(
  //         `➡️ contact details: ${JSON.stringify(fetchContact.properties)}`
  //       );

  //       const token = await getAccessToken();
  //       const nikohealthId = fetchContact?.properties?.nikohealth_id || null;

  //       if (token && !nikohealthId) {
  //         // if (token && fetchContact?.properties?.nikohealth_id == null) {
  //         const patient = await createPatientInNikoHealth(token, fetchContact);
  //         // if (patient.Id) {
  //         //   logger.info(
  //         //     `patient created successfuly: ${JSON.stringify(patient)}`
  //         //   );
  //         // }

  //         if (fetchContact.id && patient.Id) {
  //           // update contact here
  //           const updatedContact = await updateHubspotNikohealthId(
  //             fetchContact.id,
  //             patient.Id
  //           );

  //           // logger.info(
  //           //   `➡️ patient id updated in hubspot: ${updatedContact.id}`
  //           // );
  //           logger.info(
  //             `➡️ patient id updated in hubspot: ${JSON.stringify(
  //               updatedContact
  //             )}`
  //           );
  //         }
  //       }
  //       if (token && nikohealthId) {
  //         // TODO : Update patient in NikoHealth Here
  //         logger.info(
  //           `➡️ updating patient ${fetchContact?.properties?.nikohealth_id} in NikoHealth... `
  //         );
  //         const updatePatient = await updatePatientInNikoHealth(
  //           token,
  //           fetchContact
  //         );
  //       }
  //     } else {
  //       logger.info(
  //         `➡️ sync_to_nikohealth is false for objectId: ${contactDetails.objectId}`
  //       );
  //     }

  //     logger.info(`➡️ Webhook processed successfully`);
  //     return;
  //   } catch (error) {
  //     logger.error("Webhook failed:", {
  //       message: error?.message,
  //       stack: error?.stack,
  //     });

  //     return;
  //   }
  // });
}

async function processWebhook(fetchContact) {
  try {
    // // Based on objectId I need to retrieve the contact details, and check if sync_to_nikohealth is true
    // const fetchContact = await fetchContactBasedOnObjectId(objectId);

    if (!fetchContact?.id) {
      logger.error(
        `❌ Error fetching Contact details for objectId: ${objectId}`
      );
      return;
    }

    logger.info(`➡️ contact detail Id: ${fetchContact.id}`);
    logger.info(
      `➡️ contact details: ${JSON.stringify(fetchContact.properties)}`
    );

    // const token = await getAccessToken();
    const token = await fetchToken();
    // logger.info(`Token: ${token}`);
    const nikohealthId = fetchContact?.properties?.nikohealth_id || null;

    if (token && !nikohealthId) {
      // if (token && fetchContact?.properties?.nikohealth_id == null) {
      const patient = await createPatientInNikoHealth(token, fetchContact);
      // if (patient.Id) {
      //   logger.info(
      //     `patient created successfuly: ${JSON.stringify(patient)}`
      //   );
      // }

      if (fetchContact.id && patient.Id) {
        // update contact here

        const updatedContact = await runWithRetry(() =>
          updateHubspotNikohealthId(fetchContact.id, patient.Id)
        );

        // logger.info(`➡️ patient id updated in hubspot: ${updatedContact.id}`);
        logger.info(
          `➡️ patient id updated in hubspot: ${JSON.stringify(updatedContact)}`
        );
      }
    } else if (token && nikohealthId) {
      // TODO : Update patient in NikoHealth Here
      logger.info(
        `➡️ updating patient ${fetchContact?.properties?.nikohealth_id} in NikoHealth... `
      );
      const updatePatient = await updatePatientInNikoHealth(
        token,
        fetchContact
      );
      const updateContact = await runWithRetry(() =>
        updateHUbspotSyncComplete(fetchContact.id)
      );
      logger.info(
        `➡️ patient updated in hubspot: ${JSON.stringify(updateContact)}`
      );
    } else {
      logger.warn(`did not go to create /update block: ${fetchContact.id}`);
    }
  } catch (error) {
    logger.error("Error processing webhook:", error.response?.data || error);
    throw error;
  }
}

export { processWebhook, webhookHandler };
