import {
  logger,
  getLastSyncTime,
  saveLastSyncTime,
  runWithRetry,
} from "../index.js";
import { hubspotClientPromise } from "../configs/hubspot.config.js";

/**
 * Delay helper
 * @param {number} ms milliseconds to wait
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ✅ Utility: removes undefined, null, or empty string values
function cleanProps(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(
      ([, value]) => value !== undefined && value !== null && value !== ""
    )
  );
}

// async function getHubspotContacts() {
//   const contacts = [];
//   let after = undefined;

//   try {
//     const hubspotAxios = await hubspotClientPromise;
//     while (true) {
//       const params = {
//         limit: 100, // max allowed by HubSpot
//         properties: "*", // fetch ALL properties
//       };

//       if (after) params.after = after;

//       const response = await hubspotAxios.get("contacts", { params });
//       const data = response.data;

//       // append contacts
//       contacts.push(...data.results);

//       logger.info(`Fetched HubSpot contacts so far: ${contacts.length}`);

//       // check for next page
//       if (data.paging?.next?.after) {
//         after = data.paging.next.after;
//       } else {
//         break;
//       }
//     }

//     logger.info(`Total contacts fetched from HubSpot: ${contacts.length}`);

//     return contacts;
//   } catch (error) {
//     logger.error(
//       "Error fetching HubSpot contacts:",
//       error.response?.data || error.message
//     );
//     return [];
//   }
// }

/**
 * Fetch all HubSpot contacts
 * @returns {Promise<Array>} - Array of contact objects
 */
// async function getHubspotContacts() {
//   const contacts = [];
//   let hasMore = true;
//   let after = undefined;

//   try {
//     while (hasMore) {
//       const params = { limit: 100 };
//       if (after) params.after = after;

//       const response = await hubspotAxios.get("contacts", { params });
//       const data = response.data;

//       contacts.push(...data.results);

//       logger.info(`Fetched HubSpot contacts: ${contacts.length}`);

//       if (data.paging && data.paging.next) {
//         after = data.paging.next.after;
//       } else {
//         hasMore = false;
//       }
//     }

//     logger.info(`Fetched ${contacts.length} contacts from HubSpot`);

//     return contacts;
//   } catch (error) {
//     logger.error(
//       "Error fetching HubSpot contacts:",
//       error.response?.data || error.message
//     );
//     return [];
//   }
// }

// async function getHubspotContacts() {
//   try {
//     const response = await hubspotAxios.get("contacts");
//     return response.data.results;
//   } catch (error) {
//     logger.error(
//       "Error fetching HubSpot contacts:",
//       error.response?.data || error.message
//     );
//     return [];
//   }
// }

// async function getHubspotContacts() {
//   const contacts = [];
//   let after = 0;

//   const properties = [
//     "us_states",
//     "firstname",
//     "middlename",
//     "lastname",
//     "date_of_birth",
//     "gender",
//     "address",
//     "address2",
//     "city",
//     "zip",
//     "zipPlus4",
//     "country",
//     "delivery_address",
//     "delivery_address2",
//     "delivery_city",
//     "delivery_zip",
//     "delivery_country",
//     "phone",
//     "email",
//     "nikohealth_id",
//     "sync_completed",
//   ];

//   // // read last sync timestamp
//   // let lastSyncTime = getLastSyncTime();
//   // if (!lastSyncTime) {
//   //   // fallback 480 hours back for first sync
//   //   lastSyncTime = new Date(Date.now() - 480 * 60 * 60 * 1000).toISOString();
//   // } else {
//   //   // subtract 1 second to prevent missing edge cases
//   //   lastSyncTime = new Date(
//   //     new Date(lastSyncTime).getTime() - 1000
//   //   ).toISOString();
//   // }

//   // logger.info(`Filtering contacts since: ${lastSyncTime}`);

//   try {
//     const hubspotAxios = await hubspotClientPromise;

//     while (true) {
//       const payload = {
//         filterGroups: [
//           {
//             filters: [
//               {
//                 propertyName: "sync_completed",
//                 operator: "EQ",
//                 value: false,
//               },
//               {
//                 propertyName: "sync_to_nikohealth",
//                 operator: "EQ",
//                 value: true,
//               },
//             ],
//           },
//         ],
//         properties,
//         limit: 100,
//         after,
//       };

//       const response = await runWithRetry(() =>
//         hubspotAxios.post("contacts/search", payload)
//       );

//       const data = response.data;
//       contacts.push(...data.results);

//       logger.info(`Fetched HubSpot contacts so far: ${contacts.length}`);

//       if (data.paging?.next?.after !== undefined) {
//         after = data.paging.next.after;
//       } else {
//         break;
//       }
//     }

//     // const now = new Date().toISOString();

//     // if (contacts.length > 0) {
//     //   // saveLastSyncTime(now);
//     //   logger.info(`Saved new sync timestamp: ${now}`);
//     // } else {
//     //   logger.warn(`No contacts fetched — sync timestamp NOT updated.`);
//     // }

//     logger.info(`Total contacts fetched: ${contacts.length}`);
//     return contacts;
//   } catch (error) {
//     logger.error(
//       "Error fetching HubSpot contacts:",
//       error.response?.data || error
//     );
//     return [];
//   }
// }
async function getHubspotContacts() {
  const contacts = [];
  let after;

  const properties = [
    "us_states",
    "firstname",
    "middlename",
    "lastname",
    "date_of_birth",
    "gender",
    "address",
    "address2",
    "city",
    "zip",
    "zipPlus4",
    "country",
    "delivery_address",
    "delivery_address2",
    "delivery_city",
    "delivery_zip",
    "delivery_country",
    "phone",
    "email",
    "nikohealth_id",
    "sync_completed",
    "sync_to_nikohealth",
  ];

  try {
    const hubspotAxios = await hubspotClientPromise;

    do {
      // filterGroups: [
      //   {
      //     filters: [
      //       {
      //         propertyName: "sync_to_nikohealth",
      //         operator: "EQ",
      //         value: "true", // ✅ string
      //       },
      //       {
      //         propertyName: "sync_completed",
      //         operator: "EQ",
      //         value: "false", // ✅ string
      //       },
      //     ],
      //   },
      // ],
      const payload = {
        filterGroups: [
          {
            filters: [
              {
                propertyName: "sync_to_nikohealth",
                operator: "EQ",
                value: "true",
              },
              {
                propertyName: "sync_completed",
                operator: "EQ",
                value: "false",
              },
            ],
          },
        ],

        properties,
        limit: 100,
        after,
      };

      const response = await runWithRetry(() =>
        hubspotAxios.post("contacts/search", payload)
      );

      const { results, paging } = response.data;

      contacts.push(...results);
      after = paging?.next?.after;

      logger.info(`Fetched HubSpot contacts so far: ${contacts.length}`);
    } while (after);

    logger.info(`Total contacts fetched: ${contacts.length}`);
    return contacts;
  } catch (error) {
    logger.error(
      "❌ Error fetching HubSpot contacts",
      error.response?.data || error
    );
    return [];
  }
}

// async function getHubspotContacts() {
//   const contacts = [];
//   let after = 0;

//   const properties = [
//     "us_states",
//     "firstname",
//     "middlename",
//     "lastname",
//     "date_of_birth",
//     "gender",
//     "address",
//     "address2",
//     "city",
//     "zip",
//     "zipPlus4",
//     "country",
//     "delivery_address",
//     "delivery_address2",
//     "delivery_city",
//     "delivery_zip",
//     "delivery_country",
//     "phone",
//     "email",
//     "nikohealth_id",
//     "sync_completed",
//     "lastmodifieddate",
//     "createdate",
//   ];

//   // fetch modified data for last 24h
//   const lastSyncTime = Date.now() - 24 * 60 * 60 * 1000;

//   try {
//     const hubspotAxios = await hubspotClientPromise;

//     while (true) {
//       const payload = {
//         filterGroups: [
//           {
//             filters: [
//               {
//                 propertyName: "lastmodifieddate",
//                 operator: "GTE",
//                 value: lastSyncTime,
//               },
//             ],
//           },
//         ],
//         properties,
//         limit: 100,
//         after,
//       };

//       const response = await hubspotAxios.post("contacts/search", payload);

//       const data = response.data;

//       if (!data.results?.length) break;

//       contacts.push(...data.results);

//       if (data.paging?.next?.after !== undefined) {
//         after = data.paging.next.after;
//       } else break;
//     }

//     logger.info(`Total contacts fetched: ${contacts.length}`);
//     return contacts;
//   } catch (error) {
//     logger.error("Error fetching HubSpot contacts:", error);
//     return [];
//   }
// }

/*
 * Fetch all hardware orders (HubSpot Deals)
 * @returns {Promise<Array>} - Array of deal objects
 */
async function getHardwareOrders() {
  const orders = [];
  let hasMore = true;
  let after = undefined;

  try {
    const hubspotAxios = await hubspotClientPromise;
    while (hasMore) {
      const params = {
        limit: 100,
        properties:
          "dealname,amount,dealstage,createdate,custom_hardware_field",
      };
      if (after) params.after = after;

      const response = await hubspotAxios.get("hardware_orders", { params });
      const data = response.data;

      orders.push(...data.results);

      if (data.paging && data.paging.next) {
        after = data.paging.next.after;
      } else {
        hasMore = false;
      }
    }

    logger.info(`Fetched ${orders.length} hardware orders from HubSpot`);

    return orders;
  } catch (error) {
    logger.error(
      "Error fetching HubSpot hardware orders:",
      error.response?.data || error.message
    );
    return [];
  }
}

async function getHarryPotter(contactId) {
  try {
    const hubspotAxios = await hubspotClientPromise;
    const params = {
      properties:
        "firstname,lastname,email,phone,state,zip,us_states,address,date_of_birth,gender,city,hs_state_code",
    };
    const response = await hubspotAxios.get(`contacts/${contactId}`, {
      params: params,
    });

    return response.data || {};
  } catch (error) {
    logger.error(
      "Error fetching contact:",
      error.response?.data || error.message
    );
    return {};
  }
}

async function fetchContactBasedOnObjectId(objectId) {
  try {
    // ✅ FIRST: Await the promise to get the actual axios instance
    const hubspotAxios = await hubspotClientPromise;
    // const hubspotAxios = await getHubspotClient();

    if (!hubspotAxios) {
      logger.error("❌ HubSpot client not initialized");
      return null;
    }

    const properties = [
      "us_states",
      "firstname",
      "middlename",
      "lastname",
      "date_of_birth",
      "gender",
      "address",
      "address2",
      "city",
      "zip",
      "zipPlus4",
      "country",
      "delivery_address",
      "delivery_address2",
      "delivery_city",
      "delivery_zip",
      "delivery_country",
      "phone",
      "email",
      "nikohealth_id",
    ].join(",");

    const url = `contacts/${objectId}?properties=${properties}`;

    // ✅ NOW use the axios instance
    const response = await hubspotAxios.get(url);

    if (!response?.data?.id) {
      logger.error(`❌ Contact not found for objectId: ${objectId}`);
      return null;
    }

    return response.data;
  } catch (error) {
    logger.error(
      "Error fetching contact from fetchContactBasedOnObjectId:",
      error
    );
    return {}; // optional: rethrow for debugging
  }
}
async function updateHubspotNikohealthId(contactId, nikohealthId) {
  try {
    const hubspotAxios = await hubspotClientPromise;
    const updatedContact = await hubspotAxios.patch(`contacts/${contactId}`, {
      properties: {
        nikohealth_id: nikohealthId,
        sync_completed: true,
      },
    });

    // logger.info(`Updated HubSpot field nikoheal_id=${nikohealthId}`);

    return updatedContact.data;
  } catch (err) {
    logger.error("Error updating nikoheal_id:", err);
    return {};
  }
}

async function createHardware(payload) {
  if (!payload) {
    logger.warn("Payload is empty. Skipping creation.");
    return {};
  }

  const body = {
    properties: payload,
  };
  try {
    const hubspotAxios = await hubspotClientPromise;
    const response = await hubspotAxios.post("2-53204310", body);

    logger.info(
      `HubSpot Hardware created successfully: ${JSON.stringify(response.data)}`
    );

    return response.data || {};
  } catch (error) {
    logger.error(`Error :`, error.response?.data || error.message);
    return {};
  }
}

async function updateHUbspotSyncComplete(id) {
  try {
    const hubspotAxios = await hubspotClientPromise;
    const response = await hubspotAxios.patch(`contacts/${id}`, {
      properties: {
        sync_completed: true,
      },
    });

    logger.info(
      `Updated HubSpot contact sync_to_nikohealth to false for id: ${id}`
    );

    return response.data || {};
  } catch (error) {
    logger.error("Error updating HubSpot sync complete:", error);
    return {};
  }
}

export {
  getHubspotContacts,
  getHardwareOrders,
  getHarryPotter,
  fetchContactBasedOnObjectId,
  updateHubspotNikohealthId,
  createHardware,
  updateHUbspotSyncComplete,
};
