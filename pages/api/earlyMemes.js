import fetch from 'node-fetch';

// Simple in-memory cache
let cache = {
  timestamp: 0,
  data: null
};

// Cache TTL in milliseconds (e.g., 45 seconds)
const CACHE_TTL = 45000;

export default async function handler(req, res) {
  try {
    const now = Date.now();

    // Serve cached response if valid
    if (cache.data && now - cache.timestamp < CACHE_TTL) {
      return res.status(200).json({
        ...cache.data,
        cached: true
      });
    }

    // Fetch fresh data from MobyScreener
    const response = await fetch(
      'https://public-api.mobyscreener.com/public/tokens/screener/leaderboard/?network=solana'
    );
    const data = await response.json();

    const tokens = data.entries || [];

    const result = {
      source: 'mobyscreener',
      cached: false,
      timestamp: now,
      count: tokens.length,
      tokens: tokens.map(token => ({
        address: token.token_address,
        symbol: token.token_symbol,
        logo: token.token_logo,
        price_usd: token.price_usd,
        market_cap_usd: token.market_cap_usd,
        liquidity_usd: token.liquidity_usd,
        volume_usd_24h: token.volume_usd?.h24 || 0,
        launch_date: token.token_created,
        safety_tier: token.safety_tier
      }))
    };

    // Update cache
    cache = {
      timestamp: now,
      data: result
    };

    res.status(200).json(result);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
