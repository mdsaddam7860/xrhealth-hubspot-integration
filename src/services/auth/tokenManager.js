import { logger } from "../../index.js";
import axios from "axios";
import qs from "qs";
import secretManager, { secretsPromise } from "../../utils/awsSecrets.js";

// Production
const url = "https://xrhealth.nikohealth.com/api/identity/connect/token";

// Stage / Development
// const url =
//   "https://sandbox-xrhealth.nikohealth.com/api/identity/connect/token";

let accessToken = null;
let expiresAt = 0;
let refreshPromise = null;

const EXPIRY_BUFFER_MS = 2 * 60 * 1000; // refresh 2 minutes early

// async function fetchToken() {
//   const isTokenValid = accessToken && Date.now() < expiresAt - EXPIRY_BUFFER_MS;

//   if (isTokenValid) {
//     return accessToken;
//   }

//   //   const { access_token, expires_in } = await getAccessToken();
//   //   accessToken = access_token;
//   //   expiresAt = expires_in;

//   // Prevent multiple refresh calls
//   if (!refreshPromise) {
//     refreshPromise = getAccessToken()
//       .catch((err) => {
//         accessToken = null;
//         expiresAt = 0;
//         throw err;
//       })
//       .finally(() => {
//         refreshPromise = null;
//       });
//   }

//   return refreshPromise;
// }
async function fetchToken() {
  const isTokenValid = accessToken && Date.now() < expiresAt - EXPIRY_BUFFER_MS;

  if (isTokenValid) {
    return accessToken;
  }

  // Prevent multiple refresh calls
  if (!refreshPromise) {
    refreshPromise = getToken()
      .then(({ accessToken: newToken, expires_in }) => {
        accessToken = newToken;
        expiresAt = Date.now() + expires_in * 1000;
        return accessToken;
      })
      .catch((err) => {
        accessToken = null;
        expiresAt = 0;
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function getToken() {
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

    return {
      accessToken: response.data?.access_token,
      expires_in: response.data?.expires_in,
    };
    const accessToken = response.data.access_token;
    const expires_in = response.data.expires_in;
    return { accessToken, expires_in };
  } catch (error) {
    console.error(
      "Error getting access token:",
      error.response?.data || error.message
    );
    return null;
  }
}

export { fetchToken };
