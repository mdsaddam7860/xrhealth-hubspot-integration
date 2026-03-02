import { logger } from "../index.js";
import fs from "fs";
import path from "path";

/**
 * Recursively removes keys with:
 * - null
 * - undefined
 * - empty string ""
 * - empty array []
 * - empty object {}
 *
 * Can be reused for any object you want to sanitize before sending to API.
 * @param {object|array} obj
 * @returns {object|array}
 */
function cleanProps(obj) {
  if (Array.isArray(obj)) {
    // Clean each array element and filter out empty ones
    return obj
      .map(cleanProps)
      .filter(
        (v) =>
          v !== null &&
          v !== undefined &&
          !(typeof v === "string" && v.trim() === "") &&
          !(Array.isArray(v) && v.length === 0) &&
          !(typeof v === "object" && Object.keys(v).length === 0)
      );
  } else if (obj && typeof obj === "object") {
    return Object.entries(obj).reduce((acc, [key, value]) => {
      const cleanedValue = cleanProps(value);

      if (
        cleanedValue !== null &&
        cleanedValue !== undefined &&
        !(typeof cleanedValue === "string" && cleanedValue.trim() === "") &&
        !(Array.isArray(cleanedValue) && cleanedValue.length === 0) &&
        !(
          typeof cleanedValue === "object" &&
          Object.keys(cleanedValue).length === 0
        )
      ) {
        acc[key] = cleanedValue;
      }
      return acc;
    }, {});
  } else {
    return obj;
  }
}

function getNikoErrorPayload(data) {
  if (!data) return null;
  if (Array.isArray(data)) return data[0];
  if (typeof data === "object") return data;
  return null;
}

function validateUSPhoneNumber(phone) {
  if (!phone) return false;

  // Remove everything except numbers
  const digits = phone.replace(/\D/g, "");

  // If starts with country code "1", strip it
  const normalized =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  // Now it must be exactly 10 digits
  return normalized.length === 10;
}

function formatUSPhoneForNikohealth(phone) {
  const digits = phone.replace(/\D/g, "");

  const normalized =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  return normalized; // 10 digits only
}

function validateUSPhone(phone) {
  if (!phone) return null;

  const digits = phone.replace(/\D/g, "");

  // If 11 digits starting with 1, strip it
  let cleaned = digits;
  if (cleaned.length === 11 && cleaned.startsWith("1")) {
    cleaned = cleaned.slice(1);
  }

  // Must be exactly 10 digits
  if (cleaned.length !== 10) return null;

  const area = cleaned.slice(0, 3);
  const exchange = cleaned.slice(3, 6);

  // NANP rules: area & exchange cannot start with 0 or 1
  if (Number(area[0]) < 2) return null;
  if (Number(exchange[0]) < 2) return null;

  // Reject repeated fake numbers
  if (/^(\d)\1{9}$/.test(cleaned)) return null;

  return cleaned; // 10-digit number
}

// Mapping for state names to state codes
const stateCodeMap = {
  alabama: "AL",
  alaska: "AK",
  arizona: "AZ",
  arkansas: "AR",
  "american samoa": "AS",
  california: "CA",
  colorado: "CO",
  connecticut: "CT",
  delaware: "DE",
  "district of columbia": "DC",
  florida: "FL",
  georgia: "GA",
  guam: "GU",
  hawaii: "HI",
  idaho: "ID",
  illinois: "IL",
  indiana: "IN",
  iowa: "IA",
  kansas: "KS",
  kentucky: "KY",
  louisiana: "LA",
  maine: "ME",
  maryland: "MD",
  massachusetts: "MA",
  michigan: "MI",
  minnesota: "MN",
  mississippi: "MS",
  missouri: "MO",
  montana: "MT",
  nebraska: "NE",
  nevada: "NV",
  "new hampshire": "NH",
  "new jersey": "NJ",
  "new mexico": "NM",
  "new york": "NY",
  "north carolina": "NC",
  "north dakota": "ND",
  "northern mariana islands": "MP",
  ohio: "OH",
  oklahoma: "OK",
  oregon: "OR",
  pennsylvania: "PA",
  "puerto rico": "PR",
  "rhode island": "RI",
  "south carolina": "SC",
  "south dakota": "SD",
  tennessee: "TN",
  texas: "TX",
  "trust territories": "TT",
  utah: "UT",
  vermont: "VT",
  virginia: "VA",
  "virgin islands": "VI",
  washington: "WA",
  "west virginia": "WV",
  wisconsin: "WI",
  wyoming: "WY",
};

function getStateCode(stateName) {
  if (!stateName) return null;

  const normalized = stateName.trim().toLowerCase();

  // 1️⃣ If it's already a 2-letter code, return uppercase
  if (/^[a-z]{2}$/i.test(stateName)) {
    return stateName.toUpperCase();
  }

  // 2️⃣ Otherwise match full state name
  return stateCodeMap[normalized] || null;
}

function setupGracefulShutdown() {
  const signals = ["SIGTERM", "SIGINT", "SIGHUP"];

  signals.forEach((signal) => {
    process.on(signal, () => {
      logger.info(`🛑 Received ${signal}. Starting graceful shutdown...`);
      // Add cleanup logic here (close DB connections, etc.)
      setTimeout(() => {
        logger.info("👋 Shutdown complete");
        process.exit(0);
      }, 100);
    });
  });

  // Handle uncaught exceptions
  process.on("uncaughtException", (error) => {
    logger.error("💥 Uncaught Exception:", error);
    process.exit(1);
  });

  process.on("unhandledRejection", (reason, promise) => {
    logger.error("💥 Unhandled Rejection at:", promise, "reason:", reason);
  });
}

function normalizeCountryCode(input) {
  if (!input || typeof input !== "string") return null;

  let value = input.trim().toUpperCase().replace(/\./g, "");

  // Handle formats like "US - US", "India - IN", "United States - US"
  if (value.includes("-")) {
    const parts = value.split("-").map((p) => p.trim());

    // If any part is valid ISO-2, return it immediately
    const iso = parts.find((p) => /^[A-Z]{2}$/.test(p));
    if (iso) return iso;

    // Otherwise fall back to the first part (country name)
    value = parts[0];
  }

  // ✅ ISO-2 pass-through (ZW → ZW)
  if (/^[A-Z]{2}$/.test(value)) {
    return value;
  }

  const COUNTRY_MAP = {
    AFGHANISTAN: "AF",
    ALBANIA: "AL",
    ALGERIA: "DZ",
    ARGENTINA: "AR",
    AUSTRALIA: "AU",
    AUSTRIA: "AT",
    BANGLADESH: "BD",
    BELGIUM: "BE",
    BRAZIL: "BR",
    CANADA: "CA",
    CHINA: "CN",
    CROATIA: "HR",
    "CZECH REPUBLIC": "CZ",
    DENMARK: "DK",
    EGYPT: "EG",
    FINLAND: "FI",
    FRANCE: "FR",
    GERMANY: "DE",
    GREECE: "GR",
    HUNGARY: "HU",
    ICELAND: "IS",
    INDIA: "IN",
    INDONESIA: "ID",
    IRAN: "IR",
    IRELAND: "IE",
    ISRAEL: "IL",
    ITALY: "IT",
    JAPAN: "JP",
    KENYA: "KE",
    MALAYSIA: "MY",
    MEXICO: "MX",
    NETHERLANDS: "NL",
    "NEW ZEALAND": "NZ",
    NIGERIA: "NG",
    NORWAY: "NO",
    PAKISTAN: "PK",
    PHILIPPINES: "PH",
    POLAND: "PL",
    PORTUGAL: "PT",
    QATAR: "QA",
    ROMANIA: "RO",
    RUSSIA: "RU",
    "SAUDI ARABIA": "SA",
    SINGAPORE: "SG",
    "SOUTH AFRICA": "ZA",
    "SOUTH KOREA": "KR",
    SPAIN: "ES",
    "SRI LANKA": "LK",
    SWEDEN: "SE",
    SWITZERLAND: "CH",
    TAIWAN: "TW",
    THAILAND: "TH",
    TURKEY: "TR",
    UKRAINE: "UA",
    "UNITED ARAB EMIRATES": "AE",
    "UNITED KINGDOM": "GB",
    "UNITED STATES": "US",
    "UNITED STATES OF AMERICA": "US",
    URUGUAY: "UY",
    VIETNAM: "VN",
    ZIMBABWE: "ZW",
  };

  return COUNTRY_MAP[value] || null;
}

const SYNC_FILE = path.join(process.cwd(), "sync.json");

/**
 * Reads last sync time from JSON file
 */
function getLastSyncTime() {
  try {
    if (!fs.existsSync(SYNC_FILE)) return null;

    const data = JSON.parse(fs.readFileSync(SYNC_FILE, "utf8"));
    return data.lastSyncTime || null;
  } catch (err) {
    console.error("Failed to read sync file:", err.message);
    return null;
  }
}

/**
 * Saves sync time in JSON file
 */
function saveLastSyncTime(timestamp) {
  try {
    const data = { lastSyncTime: timestamp };
    fs.writeFileSync(SYNC_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Failed to write sync file:", err.message);
  }
}

async function runWithRetry(fn, retries = 3) {
  try {
    return await fn();
  } catch (err) {
    if (retries <= 0) throw err;

    logger.warn(`Retrying request, attempts left: ${retries}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));

    return runWithRetry(fn, retries - 1);
  }
}

export {
  runWithRetry,
  saveLastSyncTime,
  getLastSyncTime,
  cleanProps,
  getNikoErrorPayload,
  validateUSPhone,
  formatUSPhoneForNikohealth,
  validateUSPhoneNumber,
  getStateCode,
  setupGracefulShutdown,
  normalizeCountryCode,
};
