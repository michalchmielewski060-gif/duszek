import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3001;

const MONETARY_COSTS = {
  no_ads_7d: 1250,
  angel: 2500,
  demon: 2500
};

app.use(cors());
app.use(express.json());
app.use(express.static("."));

app.post("/api/coins/purchase", (req, res) => {
  const { itemId, coins } = req.body || {};
  const currentCoins = Number(coins);
  const cost = MONETARY_COSTS[itemId];

  if (!cost) {
    return res.status(400).json({ ok: false, error: "Nieprawidłowy przedmiot." });
  }
  if (!Number.isFinite(currentCoins) || currentCoins < cost) {
    return res.status(400).json({ ok: false, error: `Wymagane ${cost} monet.` });
  }

  const remainingCoins = currentCoins - cost;
  const noAdsUntil = itemId === "no_ads_7d" ? Date.now() + 7 * 24 * 60 * 60 * 1000 : null;

  return res.json({
    ok: true,
    itemId,
    cost,
    remainingCoins,
    noAdsUntil
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, payments: "coins_only" });
});

app.listen(PORT, () => {
  console.log(`Serwer gry Duszek 2.5D działa na porcie ${PORT} (tylko monety, bez Stripe/PLN)`);
});
