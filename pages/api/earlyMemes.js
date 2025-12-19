// api/earlyMemes.js
let cache = {
  timestamp: 0,
  data: []
};

export default async function handler(req, res) {
  try {
    const now = Date.now();
    if (now - cache.timestamp < 20000 && cache.data.length > 0) {
      return res.status(200).json({
        source: "mobyscreener",
        cached: true,
        timestamp: cache.timestamp,
        count: cache.data.length,
        tokens: cache.data
      });
    }

    // Fetch MobyScreener Solana leaderboard
    const url =
      "https://public-api.mobyscreener.com/public/tokens/screener/leaderboard/?network=solana";
    const response = await fetch(url, { headers: { accept: "application/json" } });
    const raw = await response.json();
    const rawTokens = raw.data || [];

    // Normalize tokens
    const tokens = rawTokens.map(t => ({
      token_name: t.name || t.symbol || "Unknown",
      token_symbol: t.symbol || "N/A",
      address: t.address,
      pair_url: `https://solscan.io/token/${t.address}`,
      price: parseFloat(t.price) || 0,
      volume: parseFloat(t.volume_24h) || 0,
      liquidity: parseFloat(t.liquidity) || 0,
      market_cap: parseFloat(t.market_cap) || 0,
      price_change_24h_percent: parseFloat(t.price_change_24h_percent) || 0
    }));

    // Detect early memecoins
    const earlyMemes = tokens
      .map(t => {
        const ratio = t.liquidity ? t.volume / t.liquidity : 0;
        const score = ratio * 0.6 + t.price_change_24h_percent * 0.4;
        return { ...t, score };
      })
      .filter(t => t.liquidity > 50)
      .sort((a, b) => b.score - a.score);

    // Cache results
    cache = { timestamp: now, data: earlyMemes };

    // Return top 50
    res.status(200).json({
      source: "mobyscreener",
      cached: false,
      timestamp: now,
      count: earlyMemes.length,
      tokens: earlyMemes.slice(0, 50)
    });
  } catch (err) {
    console.error("Error fetching early memecoins:", err);
    res.status(500).json({ error: err.message });
  }
}
