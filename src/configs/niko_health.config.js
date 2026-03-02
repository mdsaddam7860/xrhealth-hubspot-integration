import axios from "axios";
import { getAccessToken } from "../services/nikohealth.service.js";

// PROD
const base_url = "https://xrhealth.nikohealth.com";

// Stage / Development
// const base_url = "https://sandbox-xrhealth.nikohealth.com";

const nikohealthAxiosToken = axios.create({
  baseURL: base_url,
  headers: {
    Authorization: "Basic YOUR-ENCODED-CREDENTIALS",
    "Content-type": "application/x-www-form-urlencoded",
  },
});

async function nikohealthAxios(token) {
  if (!token) {
    token = await getAccessToken();
  }

  if (!token) {
    logger.warn("Missing NikoHealth access token");
    // throw new Error("NikoHealth access token missing");
    return null;
  }

  return axios.create({
    baseURL: base_url,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-type": "application/json",
      accept: "application/json; v=1.0",
    },
  });
}

function NHAxios(token) {
  if (!token) {
    logger.error("Missing NikoHealth access token");
    return null;
  }

  return axios.create({
    baseURL: base_url,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-type": "application/json",
      accept: "application/json; v=1.0",
    },
  });
}
export { nikohealthAxiosToken, nikohealthAxios, NHAxios };
