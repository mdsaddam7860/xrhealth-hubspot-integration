import {
  logger,
  cleanProps,
  getNikoErrorPayload,
  sendSlackError,
  validateUSPhone,
  getStateCode,
  normalizeCountryCode,
} from "../index.js";
import axios from "axios";
import qs from "qs";
import secretManager, { secretsPromise } from "../utils/awsSecrets.js";
import { nikohealthAxios } from "../configs/niko_health.config.js";

// Production
const HSContactLink = "CFda494a00993b22394574d6351dcebb06";
const HS_RecordID = "CF010a3700993b9ee870e440cc08a10516";
const locationId = "OL41257e00703bd8cbff54ecbc0ede6842";
const hubspotURL = "https://app.hubspot.com/contacts/2876316/record/0-1/";
const url = "https://xrhealth.nikohealth.com/api/identity/connect/token";

// Stage / Development
// const HSContactLink = "CF2a19f800993be29908d4ac4e619c2b16";
// const HS_RecordID = "CF92da34001a3b140855344befa229f77a";
// const locationId = "OL19e9bc00af2b011bbd9430891dcc724d";
// const hubspotURL = "https://app.hubspot.com/contacts/50721740/record/0-1/";
// const url =
//   "https://sandbox-xrhealth.nikohealth.com/api/identity/connect/token";

/**
 * Get NikoHealth access token using client credentials
 * @returns {Promise<string>} Access token
 */
async function getAccessToken() {
  try {
    // const clientId = process.env.NIKO_HEALTH_CLIENT_ID || "";
    // const clientSecret = process.env.NIKO_HEALTH_CLIENT_SECRET || "";

    await secretsPromise;

    // replace process.env with secretManager.get()
    const clientId = secretManager.get("NIKO_HEALTH_CLIENT_ID") || "";
    const clientSecret = secretManager.get("NIKO_HEALTH_CLIENT_SECRET") || "";

    // Prepare request body
    const data = qs.stringify({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    });

    const config = {
      method: "post",
      maxBodyLength: Infinity,
      url: url,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        // No need for Basic Auth here if using client_id/client_secret in body
      },
      data: data,
    };

    const response = await axios.request(config);
    // console.log("Access token:", response.data.access_token);

    // const accessToken = response.data.access_token;
    // const expires_in = response.data.expires_in;
    // return { accessToken, expires_in }; // TODO Updated Here for making token available globally for other functions

    return response.data.access_token || "";
  } catch (error) {
    console.error(
      "Error getting access token:",
      error.response?.data || error.message
    );
    return null;
  }
}

async function updatePatientInNikoHealth(token, patient) {
  logger.info(
    `Updating Patient in NikoHealth: ${patient.properties?.firstname} ${patient.properties?.lastname}`
  );
  const patientId = patient.properties?.nikohealth_id; // NikoHealth patient ID
  if (!patientId) {
    logger.warn("Patient does not have a NikoHealth ID, cannot update");
    return {};
  }

  const patientInfo = patient.properties || {};
  const validatedPhone = validateUSPhone(patientInfo?.phone);

  const buildRequestBody = (phone) => ({
    General: {
      Name: {
        FirstName: patientInfo?.firstname || "",
        MiddleName: patientInfo?.middlename || "",
        LastName: patientInfo?.lastname || "",
      },
      DateOfBirth: patientInfo?.date_of_birth || "",
      Gender: patientInfo?.gender || "",
    },
    Status: { Status: "Active" },
    Addresses: {
      Patient: {
        AddressLine: patientInfo?.address || "",
        AddressLine2: patientInfo?.address2 || "",
        City: patientInfo?.city || "",
        State: getStateCode(patientInfo?.us_states) || " ",
        Zip: patientInfo?.zip || "",
        Country: "US",
        // Country: normalizeCountryCode(
        //   patientInfo?.country || patientInfo?.delivery_country
        // ),
      },
      Delivery: {
        AddressLine:
          patientInfo?.delivery_address || patientInfo?.address || "",
        AddressLine2: patientInfo?.delivery_address2 || "",
        City: patientInfo?.delivery_city || patientInfo?.city || "",
        State: getStateCode(patientInfo?.us_states) || " ",
        Zip: patientInfo?.delivery_zip || patientInfo?.zip || "",
        Country: "US",
        // Country: normalizeCountryCode(
        //   patientInfo?.country || patientInfo?.delivery_country
        // ),
      },
    },
    Contacts: {
      Contacts: [
        ...(phone ? [{ Type: "Cell", Value: phone, CountryCode: "1" }] : []),
        ...(patientInfo?.email
          ? [{ Type: "Email", Value: patientInfo.email }]
          : []),
      ],
    },
    LocationId: locationId,
    CustomFields: [
      {
        FieldId: HS_RecordID, // HubSpot contact ID
        Value: patient.id || "",
      },
      {
        FieldId: HSContactLink,
        Value: patient?.id && `${hubspotURL}${patient.id}`,
      },
    ],
  });

  const NK_Axios = await nikohealthAxios(token);

  // declare outside so catch can reference safely
  let cleanedRequestBody = undefined;
  let requestBody = undefined;

  try {
    requestBody = buildRequestBody(validatedPhone);

    // Remove null or empty contacts
    requestBody.Contacts.Contacts = requestBody.Contacts.Contacts.filter(
      (c) => c.Value
    );
    if (!requestBody.Contacts.Contacts.length) delete requestBody.Contacts;

    cleanedRequestBody = cleanProps(requestBody);
    if (!Object.keys(cleanedRequestBody).length) {
      logger.warn("Patient object is empty. Skipping update.");
      return {};
    }

    logger.info(
      `Updating patient payload: ${JSON.stringify(cleanedRequestBody)}`
    );

    const response = await NK_Axios.put(
      `/api/external/v1/patients/${patientId}`,
      cleanedRequestBody
    );

    // Fetch the updated patient to return full object (optional but useful)
    const updatedPatient = response.data || {};
    logger.info(
      `✅ Patient updated successfully: ${JSON.stringify(updatedPatient)}`
    );

    return updatedPatient;
  } catch (error) {
    const errData = getNikoErrorPayload(error.response?.data);

    const phoneError = Array.isArray(errData)
      ? errData.some((e) => e.Message?.toLowerCase().includes("phone"))
      : errData?.Message?.toLowerCase().includes("phone");

    if (phoneError) {
      logger.warn(
        `❌ NikoHealth rejected phone for patient ${patientInfo?.firstname} ${patientInfo?.lastname}.`
      );
    }

    logger.error(
      "Error updating patient in NikoHealth",
      error.response?.data || error
    );
    // logger.error("Error updating patient in NikoHealth", {
    //   error,
    //   cleanedRequestBody,
    // });
    await sendSlackError("NikoHealth Update Failed", error, cleanedRequestBody);
    throw error;
    // return {};
  }
}

async function getPatientFromNikoHealth(token) {
  try {
    const NK_Axios = await nikohealthAxios(token);
    let allPatients = [];
    let pageIndex = 0;
    let totalPages = 1;

    do {
      const response = await NK_Axios.get(
        `/api/external/v1/patients?pageIndex=${pageIndex}&pageSize=50`
      );

      const patients = response.data?.Items || [];
      const totalCount = response.data?.TotalCount || 0;
      allPatients.push(...patients);

      // logger.info(
      //   `Fetched Patient from NikoHealth : ${allPatients.length} / ${totalCount}`
      // );

      totalPages = Math.ceil(totalCount / 50);
      pageIndex++;
    } while (pageIndex < totalPages);

    logger.info(`Fetched Patient from NikoHealth : ${allPatients.length}`);

    return allPatients;
  } catch (error) {
    console.error("Error fetching patients from NikoHealth:", error);
    return [];
  }
}

async function createPatientInNikoHealth(token, patient) {
  try {
    const patientId = patient.id || "";
    const patientInfo = patient.properties || {};

    // Validate phone BEFORE sending first attempt
    const validatedPhone = validateUSPhone(patientInfo?.phone);

    // logger.info(`patient info : ${JSON.stringify(patientInfo)}`);

    const buildRequestBody = (phone) => ({
      General: {
        Name: {
          FirstName: patientInfo?.firstname || "",
          MiddleName: patientInfo?.middlename || "",
          LastName: patientInfo?.lastname || "",
        },
        DateOfBirth: patientInfo?.date_of_birth || "",
        Gender: patientInfo?.gender || "",
      },
      Status: { Status: "Active" },
      Addresses: {
        Patient: {
          AddressLine: patientInfo?.address || "",
          AddressLine2: patientInfo?.address2 || "",
          City: patientInfo?.city || "",
          State: getStateCode(patientInfo?.us_states) || " ",
          Zip: patientInfo?.zip || "",
          ZipPlus4: patientInfo?.zipPlus4 || "",
          Country: "US",
          // Country: normalizeCountryCode(
          //   patientInfo?.country || patientInfo?.delivery_country
          // ),
        },
        Delivery: {
          AddressLine:
            patientInfo?.delivery_address || patientInfo?.address || "",
          AddressLine2: patientInfo?.delivery_address2 || "",
          City: patientInfo?.city || patientInfo?.delivery_city || "",
          State: getStateCode(patientInfo?.us_states) || " ",
          Zip: patientInfo?.delivery_zip || patientInfo?.zip || "",
          ZipPlus4:
            patientInfo?.delivery_zipPlus4 || patientInfo?.zipPlus4 || "",
          Country: "US",
          // Country: normalizeCountryCode(
          //   patientInfo?.country || patientInfo?.delivery_country
          // ),
        },
        SkipPatientAddressVerification: true,
        SkipDeliveryAddressVerification: true,
      },
      Contacts: {
        Contacts: [
          ...(phone
            ? [
                {
                  Type: "Cell",
                  Value: phone,
                  CountryCode: "1",
                },
              ]
            : []),
          ...(patientInfo?.email
            ? [
                {
                  Type: "Email",
                  Value: patientInfo.email,
                },
              ]
            : []),
        ],
      },
      LocationId: locationId,
      CustomFields: [
        {
          FieldId: HS_RecordID, // HubSpot contact ID
          Value: patient.id || "",
        },
        {
          FieldId: HSContactLink,
          Value: patient?.id && `${hubspotURL}${patient.id}`, // HubSpot contact ID + URL
        },
      ],
    });

    const NK_Axios = await nikohealthAxios(token);

    for (let attempt = 1; attempt <= 2; attempt++) {
      const isRetry = attempt === 2;
      const phoneToSend = !isRetry ? validatedPhone : null; // first attempt sends validated phone
      let requestBody = buildRequestBody(phoneToSend);

      // Remove only phone contact if phone is null
      requestBody.Contacts.Contacts = requestBody.Contacts.Contacts.filter(
        (c) => c.Type !== "Cell" || c.Value
      );

      // If after filtering the Contacts array becomes empty → remove Contacts
      if (requestBody.Contacts.Contacts.length === 0) {
        delete requestBody.Contacts;
      }

      const cleanedRequestBody = cleanProps(requestBody);

      if (!Object.keys(cleanedRequestBody).length) {
        logger.warn("Patient object is empty. Skipping creation.");
        return {};
      }

      try {
        logger.info(`payload : ${JSON.stringify(cleanedRequestBody)}`); // print payload
        const response = await NK_Axios.post(
          "/api/external/v1/patients",
          cleanedRequestBody
        );

        // logger.info(`response : ${JSON.stringify(response)}`);

        logger.info(
          `✅ Patient created in NikoHealth${
            isRetry ? " (without phone)" : ""
          }: ${response?.data?.Id}`
        );
        return response?.data || {};
      } catch (error) {
        const errData = getNikoErrorPayload(error.response?.data);

        // Patient already exists → do not skip Slack
        if (
          errData?.Message ===
            "Patient with the same Name and Birthday already exists." &&
          errData?.Code === "Validation"
        ) {
          logger.info(`Patient already exists in NikoHealth`);
          await sendSlackError(
            "Webhook Sync Failed",
            error,
            cleanedRequestBody
          );
          throw error;
        }

        const phoneError = Array.isArray(errData)
          ? errData.some((e) => e.Message?.toLowerCase().includes("phone"))
          : errData?.Message?.toLowerCase().includes("phone");

        if (!isRetry && phoneError) {
          logger.warn(
            `❌ NikoHealth rejected phone for patient ${patientInfo?.firstname} ${patientInfo?.lastname}. Retrying without phone...`
          );

          await sendSlackError(
            "NikoHealth Phone Error (1st Attempt)",
            error,
            cleanedRequestBody
          );

          continue; // Retry without phone
        }

        // ============================
        //   SECOND ATTEMPT (no phone)
        // ============================
        if (isRetry && phoneError) {
          await sendSlackError(
            "NikoHealth Phone Error After Removing Phone (2nd Attempt)",
            error,
            cleanedRequestBody
          );
          return {};
        }

        // =================================
        //   OTHER NON-PHONE ERRORS (ANY ATTEMPT)
        // =================================
        logger.error("Error creating Patient in NikoHealth, sending Slack");
        await sendSlackError("Webhook Sync Failed", error, cleanedRequestBody);
        throw error;
        // return {};
      }
    }
  } catch (error) {
    throw error;
  }
}

export {
  getAccessToken,
  getPatientFromNikoHealth,
  createPatientInNikoHealth,
  updatePatientInNikoHealth,
};
