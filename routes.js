import express from "express";
import { config, recordLogin } from "./store.js";
import { sendLoginNotification } from "./bot.js";

export function createRouter(botClient) {
  const router = express.Router();

  const API_KEY = process.env.API_KEY ?? "change_me";

  // ── Auth middleware ──────────────────────────────────────────────────────────
  function requireApiKey(req, res, next) {
    if (req.headers["x-api-key"] !== API_KEY) {
      return res.status(403).json({ error: "Invalid or missing API key" });
    }
    next();
  }

  // ── GET /api/status ──────────────────────────────────────────────────────────
  router.get("/status", (req, res) => {
    res.json({
      status:       config.status,
      version:      config.version,
      force_update: config.forceUpdate,
      message:      config.message,
    });
  });

  // ── POST /api/login ──────────────────────────────────────────────────────────
  router.post("/login", requireApiKey, async (req, res) => {
    const { username, hwid, version } = req.body ?? {};

    if (!username || !hwid || !version) {
      return res.status(400).json({ error: "username, hwid and version are required" });
    }

    recordLogin(username, hwid, version);

    const updateRequired = version !== config.version;
    console.log(`[API] Login: user=${username} version=${version} update_required=${updateRequired}`);

    if (botClient.isReady()) {
      await sendLoginNotification(botClient, { username, hwid, version, updateRequired });
    } else {
      console.warn("[API] Bot not ready — notification skipped");
    }

    res.json({
      status:          config.status,
      update_required: updateRequired,
      latest_version:  config.version,
      force_update:    config.forceUpdate,
      message:         config.message,
    });
  });

  // ── GET /health ──────────────────────────────────────────────────────────────
  router.get("/health", (req, res) => {
    res.json({
      status:         "ok",
      discord_ready:  botClient.isReady(),
      client_status:  config.status,
      version:        config.version,
    });
  });

  return router;
}
