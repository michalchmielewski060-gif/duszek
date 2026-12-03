# Duszek 2.5D — Własna strona z płatnościami w PLN (Stripe)

W paczce znajdziesz:
- `index.html` — cała gra + ekran główny + duży sklep skinów + reklama co 10. zgon + obsługa płatności PLN.
- `server.js` — gotowy backend Node.js + Stripe Checkout + webhook potwierdzający płatność.
- `package.json` — zależności serwera.

## Jak uruchomić lokalnie
1. Zainstaluj zależności:
   `npm install`
2. Ustaw zmienne środowiskowe ze Stripe (konto w trybie testowym, a później produkcyjnym):
   - `STRIPE_SECRET_KEY`
   - `STRIPE_WEBHOOK_SECRET`
3. Uruchom serwer:
   `npm start`
4. W `index.html` ustaw `PAYMENT_API_BASE` na adres swojego serwera (np. `https://api.twojadomena.pl`), jeśli front i backend są na osobnych domenach.
