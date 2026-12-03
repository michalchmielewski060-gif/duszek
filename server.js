import express from "express";
import cors from "cors";
import Stripe from "stripe";

const app = express();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_wklej_swoj_klucz");

const PORT = process.env.PORT || 3001;
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || "whsec_wklej_swoj_sekret";

// Ceny w groszach PLN
const PRODUCTS = {
  angel: { name: "Duszek 2.5D — Skin: Anioł", amountGrosze: 1500 },
  demon: { name: "Duszek 2.5D — Skin: Demon", amountGrosze: 1500 },
  no_ads: { name: "Duszek 2.5D — Brak reklam na stałe", amountGrosze: 1999 }
};

// W produkcji podmień to na prawdziwą bazę danych (np. PostgreSQL / Redis / Supabase / Firestore)
const entitlementsByPlayer = new Map();

function getPlayerEntitlements(playerId) {
  if (!entitlementsByPlayer.has(playerId)) {
    entitlementsByPlayer.set(playerId, { noAds: false, skins: [] });
  }
  return entitlementsByPlayer.get(playerId);
}

function grantProduct(playerId, productId) {
  const ent = getPlayerEntitlements(playerId);
  if (productId === "no_ads") {
    ent.noAds = true;
  } else if ((productId === "angel" || productId === "demon") && !ent.skins.includes(productId)) {
    ent.skins.push(productId);
  }
}

// Webhook Stripe wymaga surowego body (raw), więc rejestrujemy go przed express.json()
app.post("/api/webhook", express.raw({ type: "application/json" }), (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, WEBHOOK_SECRET);
  } catch (err) {
    console.error("Błąd podpisu webhooka Stripe:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (session.payment_status === "paid") {
      const playerId = session.metadata?.playerId;
      const productId = session.metadata?.productId;
      if (playerId && productId) {
        grantProduct(playerId, productId);
        console.log(`Przyznano ${productId} dla gracza ${playerId}`);
      }
    }
  }

  res.json({ received: true });
});

app.use(cors());
app.use(express.json());
app.use(express.static("."));

app.post("/api/create-checkout-session", async (req, res) => {
  try {
    const { productId, playerId, returnUrl } = req.body || {};
    const product = PRODUCTS[productId];
    if (!product || !playerId) {
      return res.status(400).json({ error: "Nieprawidłowy produkt lub identyfikator gracza." });
    }

    const baseUrl = (returnUrl || "http://localhost:3001/").replace(/\/$/, "");
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      currency: "pln",
      line_items: [
        {
          price_data: {
            currency: "pln",
            product_data: {
              name: product.name
            },
            unit_amount: product.amountGrosze
          },
          quantity: 1
        }
      ],
      metadata: {
        playerId: String(playerId),
        productId
      },
      success_url: `${baseUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/?checkout=cancel`
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error("Błąd tworzenia sesji płatności:", err);
    res.status(500).json({ error: "Błąd bramki płatności." });
  }
});

app.get("/api/checkout-status", async (req, res) => {
  try {
    const { session_id: sessionId, playerId } = req.query;
    if (!sessionId) {
      return res.status(400).json({ error: "Brak session_id." });
    }
    const session = await stripe.checkout.sessions.retrieve(String(sessionId));
    const paid = session.payment_status === "paid";
    const productId = session.metadata?.productId || null;
    if (paid && playerId && productId) {
      grantProduct(String(playerId), productId);
    }
    res.json({ paid, productId });
  } catch (err) {
    res.status(500).json({ error: "Nie udało się sprawdzić statusu płatności." });
  }
});

app.get("/api/entitlements", (req, res) => {
  const playerId = String(req.query.playerId || "");
  if (!playerId) return res.json({ noAds: false, skins: [] });
  res.json(getPlayerEntitlements(playerId));
});

app.listen(PORT, () => {
  console.log(`Serwer gry i płatności działa na http://localhost:${PORT}`);
});
