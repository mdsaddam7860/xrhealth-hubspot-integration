// utils/awsSecrets.js
import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";
import dotenv from "dotenv";

class SecretManager {
  constructor() {
    this.secrets = null;
    this.isLoaded = false;
    this.loadPromise = null;
  }

  async load() {
    // Prevent multiple loads
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = (async () => {
      try {
        if (process.env.NODE_ENV === "development") {
          await this.loadFromDotenv();
        } else {
          await this.loadFromAWS();
        }
        this.isLoaded = true;
        console.log("✅ Secrets loaded successfully");
        return this.secrets;
      } catch (error) {
        console.error("❌ Failed to load secrets:", error);
        throw error;
      }
    })();

    return this.loadPromise;
  }

  async loadFromAWS() {
    const client = new SecretsManagerClient({
      region: process.env.REGION || process.env.AWS_REGION || "eu-west-1",
    });

    const response = await client.send(
      new GetSecretValueCommand({
        SecretId:
          process.env.SECRET ||
          process.env.AWS_SECRET_NAME ||
          "stage/op-integration/elasticbeanstalk",
        VersionStage: "AWSCURRENT",
      })
    );

    this.secrets = JSON.parse(response.SecretString);

    // Also set them as environment variables for compatibility
    this.setAsEnvVariables();
  }

  async loadFromDotenv() {
    // Load from .env file
    dotenv.config();

    // Extract only the secrets we care about
    this.secrets = {
      PORT: process.env.PORT,
      HUBSPOT_PRIVATE_ACCESS_TOKEN: process.env.HUBSPOT_PRIVATE_ACCESS_TOKEN,
      NIKO_HEALTH_CLIENT_ID: process.env.NIKO_HEALTH_CLIENT_ID,
      NIKO_HEALTH_CLIENT_SECRET: process.env.NIKO_HEALTH_CLIENT_SECRET,
      SLACK_WEBHOOK_URL: process.env.SLACK_WEBHOOK_URL,
      NODE_ENV: process.env.NODE_ENV || "development",
    };
  }

  setAsEnvVariables() {
    if (!this.secrets) return;

    // Set secrets as environment variables for backward compatibility
    Object.entries(this.secrets).forEach(([key, value]) => {
      if (!process.env[key]) {
        process.env[key] = value;
      }
    });
  }

  // get(key) {
  //   if (!this.isLoaded) {
  //     throw new Error(
  //       `Secrets not loaded. Call await secretManager.load() first. Trying to access: ${key}`
  //     );
  //   }

  //   // Check loaded secrets first, then environment variables
  //   return this.secrets?.[key] || process.env[key];
  // }
  get(key) {
    // Do NOT throw during bootstrap
    return this.secrets?.[key] || process.env[key];
  }

  // getAll() {
  //   if (!this.isLoaded) {
  //     throw new Error(
  //       "Secrets not loaded. Call await secretManager.load() first."
  //     );
  //   }
  //   return { ...this.secrets };
  // }

  // Helper methods for your specific secrets
  getAll() {
    return { ...(this.secrets || {}) };
  }
  getPort() {
    return this.get("PORT") || 5000;
  }

  getHubspotToken() {
    return this.get("HUBSPOT_PRIVATE_ACCESS_TOKEN");
  }

  getNikoHealthClientId() {
    return this.get("NIKO_HEALTH_CLIENT_ID");
  }

  getNikoHealthClientSecret() {
    return this.get("NIKO_HEALTH_CLIENT_SECRET");
  }

  getSlackWebhookUrl() {
    return this.get("SLACK_WEBHOOK_URL");
  }

  isDevelopment() {
    return this.get("NODE_ENV") === "development";
  }
}

// Create and export singleton instance
const secretManager = new SecretManager();

// Export the promise for immediate loading
export const secretsPromise = secretManager.load();

// Export the instance for direct access
export default secretManager;
