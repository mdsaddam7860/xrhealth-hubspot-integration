import { logger } from "./utils/logger.js";
import { hubspotAxios } from "./configs/hubspot.config.js";
import { nikohealthAxiosToken } from "./configs/niko_health.config.js";

import {
  getHubspotContacts,
  getHardwareOrders,
  getHarryPotter,
  fetchContactBasedOnObjectId,
  updateHubspotNikohealthId,
  createHardware,
  updateHUbspotSyncComplete,
} from "./services/hubspot.service.js";

import {
  getAccessToken,
  getPatientFromNikoHealth,
  createPatientInNikoHealth,
  updatePatientInNikoHealth,
} from "./services/nikohealth.service.js";

import {
  runWithRetry,
  saveLastSyncTime,
  getLastSyncTime,
  cleanProps,
  getNikoErrorPayload,
  validateUSPhone,
  getStateCode,
  setupGracefulShutdown,
  normalizeCountryCode,
} from "./utils/helper.util.js";

import { sendSlackError } from "./utils/slack.js";
import { fetchToken } from "./services/auth/tokenManager.js";
import { processWebhook, webhookHandler } from "./webhook/webhookHandler.js";

export {
  runWithRetry,
  saveLastSyncTime,
  getLastSyncTime,
  fetchToken,
  updateHUbspotSyncComplete,
  normalizeCountryCode,
  getHarryPotter,
  logger,
  hubspotAxios,
  nikohealthAxiosToken,
  cleanProps,
  getHubspotContacts,
  getHardwareOrders,
  getAccessToken,
  getPatientFromNikoHealth,
  createPatientInNikoHealth,
  getNikoErrorPayload,
  webhookHandler,
  processWebhook,
  sendSlackError,
  fetchContactBasedOnObjectId,
  validateUSPhone,
  getStateCode,
  updateHubspotNikohealthId,
  updatePatientInNikoHealth,
  createHardware,
  setupGracefulShutdown,
};
