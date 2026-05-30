import "dotenv/config";
import express from "express";
import { createBot } from "./bot.js";
import { createRouter } from "./routes.js";

const PORT = process.env.API_PORT ?? 8000;

// ── Start Discord bot ──────────────────────────────────────────────────────────
const botClient = createBot();
await botClient.login(process.env.DISCORD_BOT_TOKEN);

// ── Start Express ──────────────────────────────────────────────────────────────
const app = express();
app.use(express.json());
app.use("/api", createRouter(botClient));

app.listen(PORT, () => {
  console.log(`[API] Running on http://0.0.0.0:${PORT}`);
});
