
const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, {polling: true});

const liveUsers = new Set();
const whaleUsers = new Set();
const alertUsers = new Set();

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, `🔥 **Welcome to CryptoViper FREE!**

**Commands:**
/live - Real-time token discoveries
/whale - Whale movement alerts
/alert - Big crypto news alerts

All FREE, all alpha-packed! 🚀
`, {parse_mode: 'Markdown'});
});

bot.onText(/\/live/, async (msg) => {
  const chatId = msg.chat.id;
  if (liveUsers.has(chatId)) {
    liveUsers.delete(chatId);
    bot.sendMessage(chatId, "❌ **Live discoveries OFF**");
  } else {
    liveUsers.add(chatId);
    bot.sendMessage(chatId, "✅ **Live discoveries ON** - Alpha incoming!");
    const discovery = await getLiveDiscovery();
    if (discovery) sendLiveAlert(chatId, discovery);
  }
});

bot.onText(/\/whale/, async (msg) => {
  const chatId = msg.chat.id;
  if (whaleUsers.has(chatId)) {
    whaleUsers.delete(chatId);
    bot.sendMessage(chatId, "❌ **Whale alerts OFF**");
  } else {
    whaleUsers.add(chatId);
    bot.sendMessage(chatId, "🐋 **Whale alerts ON** - Big moves tracked!");
    const whaleMove = await getWhaleActivity();
    if (whaleMove) sendWhaleAlert(chatId, whaleMove);
  }
});

bot.onText(/\/alert/, async (msg) => {
  const chatId = msg.chat.id;
  if (alertUsers.has(chatId)) {
    alertUsers.delete(chatId);
    bot.sendMessage(chatId, "❌ **News alerts OFF**");
  } else {
    alertUsers.add(chatId);
    bot.sendMessage(chatId, "📰 **News alerts ON** - Stay informed!");
    const news = await getBigNews();
    if (news) sendNewsAlert(chatId, news);
  }
});

async function getLiveDiscovery() {
  try {
    const res = await axios.get('https://api.dexscreener.com/latest/dex/search?q=new');
    const tokens = res.data.pairs.filter(pair => pair.volume.h24 > 50000 && pair.priceChange.h1 > 10);
    if (tokens.length > 0) {
      const t = tokens[0];
      return {
        symbol: t.baseToken.symbol,
        name: t.baseToken.name,
        price: parseFloat(t.priceUsd).toFixed(6),
        change1h: t.priceChange.h1.toFixed(2),
        volume: Math.floor(t.volume.h24 / 1000),
        dex: t.dexId,
        address: t.baseToken.address
      };
    }
  } catch (e) {
    console.error('Live discovery error:', e);
  }
  return null;
}

async function getWhaleActivity() {
  try {
    // Using CoinGecko's whale transfers API is non-free,
    // so using DexScreener biggest transactions as mock
    const res = await axios.get('https://api.dexscreener.com/latest/dex/search?q=whale');
    if (res.data.pairs?.length > 0) {
      const t = res.data.pairs[0];
      return {
        amount: Math.floor(t.volume.h24/1000),
        from: 'Unknown',
        to: 'Unknown',
        hash: 'Unavailable',
        gasUsed: 'N/A'
      };
    }
  } catch (e) {
    console.error('Whale tracking error:', e);
  }
  return null;
}

async function getBigNews() {
  try {
    const res = await axios.get('https://api.coingecko.com/api/v3/search/trending');
    const coin = res.data.coins[0].item;
    return {
      title: `${coin.name} (${coin.symbol}) is trending!`,
      summary: `Rank #${coin.market_cap_rank}, watch for pumps and dumps!`,
      url: `https://coingecko.com/en/coins/${coin.id}`,
      source: 'CoinGecko',
      time: new Date().toISOString()
    };
  } catch (e) {
    console.error('News fetch error:', e);
  }
  return null;
}

function sendLiveAlert(chatId, data) {
  const msg = `🚨 **LIVE DISCOVERY**

🔥 **${data.symbol}** - ${data.name}
💰 Price: $${data.price}
📈 1h Change: +${data.change1h}%
💎 Volume: $${data.volume}k
🏪 DEX: ${data.dex}

Contract: \`${data.address}\`
`;
  bot.sendMessage(chatId, msg, {parse_mode: 'Markdown'});
}

function sendWhaleAlert(chatId, data) {
  const msg = `🐋 **WHALE ALERT**

💰 Estimated Volume: $${data.amount}k
📤 From: ${data.from}
📥 To: ${data.to}
⛽ Gas: ${data.gasUsed}

Hash: ${data.hash}`;
  bot.sendMessage(chatId, msg, {parse_mode: 'Markdown'});
}

function sendNewsAlert(chatId, data) {
  const msg = `📰 **BREAKING NEWS**

🔥 **${data.title}**

${data.summary}

🔗 [Read More](${data.url})
📅 ${data.source} - ${new Date(data.time).toLocaleString()}`;
  bot.sendMessage(chatId, msg, {parse_mode: 'Markdown'});
}

setInterval(async () => {
  if (liveUsers.size > 0) {
    const data = await getLiveDiscovery();
    if (data) liveUsers.forEach(id => sendLiveAlert(id, data));
  }
  if (whaleUsers.size > 0) {
    const data = await getWhaleActivity();
    if (data) whaleUsers.forEach(id => sendWhaleAlert(id, data));
  }
  if (alertUsers.size > 0 && Math.random() > 0.7) {
    const data = await getBigNews();
    if (data) alertUsers.forEach(id => sendNewsAlert(id, data));
  }
}, 300000);

console.log('🚀 CryptoViper FREE bot running...');
