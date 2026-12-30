# POSR WhatsApp Web sidecar

Pairs one WhatsApp account with `whatsapp-web.js` and sends text over HTTP.

The POS SPA never calls this service directly. The API stores the LAN URL and API key, then proxies QR, session, and send.

## Run

```bash
cp .env.example .env
# set WHATSAPP_API_KEY to the same value saved in Integrations → WhatsApp
npm install
npm start
```

Compose builds this folder, publishes **3144**, and keeps LocalAuth files on the `whatsapp-auth` volume.

## Endpoints

| Method | Path | Auth |
|---|---|---|
| GET | `/health` | none |
| GET | `/session` | API key or POS session JWT |
| GET | `/session/qr` | API key or POS session JWT |
| POST | `/session/start` | API key or POS session JWT |
| POST | `/session/logout` | API key or POS session JWT |
| POST | `/messages/send` | API key or POS session JWT |

`POST /messages/send` body: `{ "to": "923001234567", "body": "Hello" }`.
