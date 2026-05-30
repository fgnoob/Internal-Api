import { Client, GatewayIntentBits, EmbedBuilder, Events } from "discord.js";
import { config, loginHistory, getTodayLoginCount } from "./store.js";

const REQUIRED_ROLE = "Moderator";

const COLOR_ONLINE  = 0x1D9E75;
const COLOR_OFFLINE = 0xE24B4A;
const COLOR_WARN    = 0xBA7517;
const COLOR_INFO    = 0x378ADD;

function hasRole(member) {
  return member.roles.cache.some(r => r.name === REQUIRED_ROLE);
}

export function createBot() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.once(Events.ClientReady, () => {
    console.log(`[Bot] Logged in as ${client.user.tag}`);
  });

  // ── Command handler ─────────────────────────────────────────────────────────

  client.on(Events.MessageCreate, async (msg) => {
    if (msg.author.bot || !msg.content.startsWith("!")) return;

    const [cmd, ...args] = msg.content.slice(1).trim().split(/\s+/);

    // Role check
    if (!hasRole(msg.member)) {
      await msg.reply({
        embeds: [new EmbedBuilder()
          .setDescription(`You need the **${REQUIRED_ROLE}** role to use commands.`)
          .setColor(COLOR_OFFLINE)],
      });
      return;
    }

    // ── !status online | offline ──────────────────────────────────────────────
    if (cmd === "status") {
      const val = args[0]?.toLowerCase();
      if (val !== "online" && val !== "offline") {
        return msg.reply("Usage: `!status online` or `!status offline`");
      }
      config.status = val;
      const embed = new EmbedBuilder()
        .setTitle("Status updated")
        .setDescription(`Client status set to **${val}**`)
        .setColor(val === "online" ? COLOR_ONLINE : COLOR_OFFLINE)
        .setTimestamp()
        .setFooter({ text: `by ${msg.author.tag}` });
      await msg.reply({ embeds: [embed] });
    }

    // ── !version 1.2.0 ────────────────────────────────────────────────────────
    else if (cmd === "version") {
      const val = args[0];
      if (!val) return msg.reply("Usage: `!version <x.y.z>`");
      config.version = val;
      const embed = new EmbedBuilder()
        .setTitle("Version updated")
        .setDescription(`Latest version set to **${val}**`)
        .setColor(COLOR_INFO)
        .setTimestamp()
        .setFooter({ text: `by ${msg.author.tag}` });
      await msg.reply({ embeds: [embed] });
    }

    // ── !forceupdate on | off ─────────────────────────────────────────────────
    else if (cmd === "forceupdate") {
      const val = args[0]?.toLowerCase();
      if (val !== "on" && val !== "off") {
        return msg.reply("Usage: `!forceupdate on` or `!forceupdate off`");
      }
      config.forceUpdate = val === "on";
      const embed = new EmbedBuilder()
        .setTitle(`Force update ${config.forceUpdate ? "enabled" : "disabled"}`)
        .setDescription(
          config.forceUpdate
            ? `Clients will automatically update to **${config.version}**`
            : "Clients will be prompted to update optionally"
        )
        .setColor(config.forceUpdate ? COLOR_WARN : COLOR_ONLINE)
        .setTimestamp()
        .setFooter({ text: `by ${msg.author.tag}` });
      await msg.reply({ embeds: [embed] });
    }

    // ── !message <text> ───────────────────────────────────────────────────────
    else if (cmd === "message") {
      const text = args.join(" ");
      if (!text) return msg.reply("Usage: `!message <text>`");
      config.message = text;
      const embed = new EmbedBuilder()
        .setTitle("Message updated")
        .setDescription(`**${text}**`)
        .setColor(COLOR_INFO)
        .setTimestamp()
        .setFooter({ text: `by ${msg.author.tag}` });
      await msg.reply({ embeds: [embed] });
    }

    // ── !stats ────────────────────────────────────────────────────────────────
    else if (cmd === "stats") {
      const today  = getTodayLoginCount();
      const total  = Object.values(loginHistory).flat().length;
      const unique = Object.keys(loginHistory).length;
      const embed = new EmbedBuilder()
        .setTitle("Login stats")
        .setColor(COLOR_INFO)
        .addFields(
          { name: "Logins today",    value: String(today),                inline: true },
          { name: "Total logins",    value: String(total),                inline: true },
          { name: "Unique users",    value: String(unique),               inline: true },
          { name: "Status",          value: config.status,                inline: true },
          { name: "Version",         value: config.version,               inline: true },
          { name: "Force update",    value: String(config.forceUpdate),   inline: true },
        )
        .setTimestamp();
      await msg.reply({ embeds: [embed] });
    }

    // ── !lookup <username> ────────────────────────────────────────────────────
    else if (cmd === "lookup") {
      const username = args[0];
      if (!username) return msg.reply("Usage: `!lookup <username>`");
      const records = loginHistory[username];
      if (!records?.length) {
        return msg.reply({ embeds: [new EmbedBuilder()
          .setDescription(`No login history found for \`${username}\``)
          .setColor(COLOR_WARN)] });
      }
      const embed = new EmbedBuilder()
        .setTitle(`Login history — ${username}`)
        .setColor(COLOR_INFO)
        .setTimestamp()
        .setFooter({ text: `Showing last ${Math.min(records.length, 10)} of ${records.length}` });
      for (const r of records.slice(-10).reverse()) {
        const ts = new Date(r.timestamp).toUTCString().replace(" GMT", " UTC");
        embed.addFields({ name: ts, value: `version \`${r.version}\` · hwid \`${r.hwid.slice(0, 12)}…\``, inline: false });
      }
      await msg.reply({ embeds: [embed] });
    }

    // ── !help ─────────────────────────────────────────────────────────────────
    else if (cmd === "help") {
      const embed = new EmbedBuilder()
        .setTitle("Bot commands")
        .setDescription(`Restricted to **${REQUIRED_ROLE}** role`)
        .setColor(COLOR_INFO)
        .addFields(
          { name: "`!status online|offline`",  value: "Enable or disable client access" },
          { name: "`!version <x.y.z>`",        value: "Set the latest client version" },
          { name: "`!forceupdate on|off`",      value: "Toggle forced update on all clients" },
          { name: "`!message <text>`",          value: "Set the status message clients display" },
          { name: "`!stats`",                   value: "Show login statistics" },
          { name: "`!lookup <username>`",       value: "Show a user's login history" },
        );
      await msg.reply({ embeds: [embed] });
    }
  });

  return client;
}

// ── Login notification (called by API route) ──────────────────────────────────

export async function sendLoginNotification(client, { username, hwid, version, updateRequired }) {
  const channelId = process.env.DISCORD_LOG_CHANNEL_ID;
  const channel   = client.channels.cache.get(channelId);
  if (!channel) { console.error(`[Bot] Channel ${channelId} not found`); return; }

  const embed = new EmbedBuilder()
    .setTitle("User login")
    .setColor(updateRequired ? COLOR_WARN : COLOR_ONLINE)
    .addFields(
      { name: "Username", value: `\`${username}\``,      inline: true },
      { name: "Version",  value: `\`${version}\``,       inline: true },
      { name: "Status",   value: updateRequired
          ? `⚠️ Update required → \`${config.version}\``
          : "✅ Up to date",                              inline: false },
      { name: "HWID",     value: `\`${hwid.slice(0,16)}…\``, inline: false },
    )
    .setTimestamp()
    .setFooter({ text: "KeyAuth Middleware" });

  await channel.send({ embeds: [embed] }).catch(e => console.error("[Bot] Send failed:", e));
}
