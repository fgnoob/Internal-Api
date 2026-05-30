// Shared state — read/written by both API routes and bot commands

export const config = {
  status:      process.env.INITIAL_STATUS       ?? "online",
  version:     process.env.INITIAL_VERSION      ?? "1.0.0",
  forceUpdate: process.env.INITIAL_FORCE_UPDATE === "true",
  message:     process.env.INITIAL_MESSAGE      ?? "System Operational",
};

// Login history — keyed by username, last 20 per user
const MAX_HISTORY = 20;
export const loginHistory = {};

export function recordLogin(username, hwid, version) {
  if (!loginHistory[username]) loginHistory[username] = [];
  loginHistory[username].push({ username, hwid, version, timestamp: new Date() });
  if (loginHistory[username].length > MAX_HISTORY)
    loginHistory[username].shift();
}

export function getTodayLoginCount() {
  const today = new Date().toDateString();
  return Object.values(loginHistory)
    .flat()
    .filter(r => new Date(r.timestamp).toDateString() === today)
    .length;
}
