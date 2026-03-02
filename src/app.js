import express from "express";
import { webhookHandler } from "./webhook/webhookHandler.js";
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.status(200).send("OK");
});

app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

app.post("/nikohealth/webhook", webhookHandler);

export { app };
