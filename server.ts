import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import axios from "axios";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Mock database for simulation
  let portfolio = {
    balance: 10000, // USD
    assets: {} as Record<string, number>, // e.g., { BTC: 0.5 }
    history: [] as any[],
  };

  let activeStrategies = [
    {
      id: "rsi-bot-btc",
      name: "RSI Reversão BTC",
      symbol: "BTCUSDT",
      status: "active",
      config: { buyRsi: 30, sellRsi: 70 },
      lastAction: "none",
    },
    {
      id: "rsi-bot-eth",
      name: "RSI Reversão ETH",
      symbol: "ETHUSDT",
      status: "paused",
      config: { buyRsi: 35, sellRsi: 65 },
      lastAction: "none",
    },
  ];

  // API Routes
  app.get("/api/portfolio", (req, res) => {
    res.json(portfolio);
  });

  app.get("/api/strategies", (req, res) => {
    res.json(activeStrategies);
  });

  app.post("/api/strategies/toggle", (req, res) => {
    const { id } = req.body;
    const strategy = activeStrategies.find((s) => s.id === id);
    if (strategy) {
      strategy.status = strategy.status === "active" ? "paused" : "active";
      res.json(strategy);
    } else {
      res.status(404).send("Strategy not found");
    }
  });

  app.get("/api/market/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      const response = await axios.get(`https://api.binance.com/api/v3/ticker/price?symbol=${symbol}`);
      res.json(response.data);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch market data" });
    }
  });

  // Background Bot Simulation (Every 10 seconds)
  setInterval(async () => {
    for (const strategy of activeStrategies) {
      if (strategy.status !== "active") continue;

      try {
        // Fetch price and simple RSI (simulated for demo)
        const priceRes = await axios.get(`https://api.binance.com/api/v3/ticker/price?symbol=${strategy.symbol}`);
        const currentPrice = parseFloat(priceRes.data.price);
        
        // In a real app, we'd fetch klines and calculate RSI
        // For simulation, let's just do a simple random RSI for demo purposes
        const simulatedRsi = 20 + Math.random() * 60; 

        if (simulatedRsi < strategy.config.buyRsi && portfolio.balance > 100) {
          // BUY
          const amountToBuy = 100 / currentPrice;
          portfolio.balance -= 100;
          portfolio.assets[strategy.symbol.replace("USDT", "")] = (portfolio.assets[strategy.symbol.replace("USDT", "")] || 0) + amountToBuy;
          portfolio.history.push({
            type: "BUY",
            symbol: strategy.symbol,
            price: currentPrice,
            amount: amountToBuy,
            timestamp: new Date().toISOString(),
          });
          strategy.lastAction = "BUY";
        } else if (simulatedRsi > strategy.config.sellRsi && portfolio.assets[strategy.symbol.replace("USDT", "")] > 0) {
          // SELL
          const amountToSell = portfolio.assets[strategy.symbol.replace("USDT", "")];
          const received = amountToSell * currentPrice;
          portfolio.balance += received;
          portfolio.assets[strategy.symbol.replace("USDT", "")] = 0;
          portfolio.history.push({
            type: "SELL",
            symbol: strategy.symbol,
            price: currentPrice,
            amount: amountToSell,
            timestamp: new Date().toISOString(),
          });
          strategy.lastAction = "SELL";
        }
      } catch (e) {
        console.error("Bot error:", e);
      }
    }
  }, 10000);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
