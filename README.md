# WHOP TradingView Access Manager

A custom WHOP app that automatically manages TradingView indicator access for your customers.

## Features

- 🔐 **Secure Webhooks**: WHOP signature validation using Standard Webhooks
- ⚡ **Instant Access**: Real-time indicator grant/revoke via RapidAPI
- 🔄 **Multi-Account**: Support for multiple TradingView credential sets
- 📊 **Admin Dashboard**: Manage credentials, mappings, and view logs
- 🎨 **Premium UI**: Dark theme with glassmorphism and animations

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your credentials:
   - `WHOP_API_KEY` - Your WHOP API key
   - `WHOP_WEBHOOK_SECRET` - Webhook secret from WHOP dashboard
   - `RAPIDAPI_KEY` - Your RapidAPI key for TradingView REST

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Open admin dashboard**
   - Navigate to http://localhost:3000/admin
   - Add TradingView credential sets
   - Map WHOP products to TradingView indicators

## WHOP Webhook Setup

1. Go to [WHOP Developer Dashboard](https://whop.com/dashboard/developer)
2. Create an App Webhook pointing to `https://your-domain.com/api/webhook`
3. Request permissions: `webhook_receive:payment`, `webhook_receive:membership`
4. Copy the webhook secret to your `.env` file

## TradingView Username Collection

For the automation to work, you must collect the buyer's TradingView username during checkout.

Configure your WHOP checkout to store it in metadata:
```json
{
  "tradingview_username": "buyer_tv_username"
}
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/webhook` | POST | WHOP webhook receiver |
| `/api/admin/creds` | GET/POST/DELETE | Manage TradingView credentials |
| `/api/admin/mapping` | GET/POST/DELETE | Manage product mappings |
| `/api/admin/logs` | GET | View access logs |
| `/api/admin/get-cookie` | POST | Auto-login to TradingView via RapidAPI |

## RapidAPI Endpoints Used

The app uses the following RapidAPI TradingView REST endpoints:
- `POST /get-cookie/` - Login and get session credentials
- `POST /add-access/` - Grant indicator access to a user
- `POST /remove-access/` - Revoke indicator access from a user
- `POST /get-access/` - List users with access to an indicator
- `POST /get-pine-ids/` - Get list of indicators owned by the account


## Deployment

Deploy to any Node.js hosting (Vercel, Railway, Render, etc.):

```bash
npm run build
npm start
```

For Vercel:
```bash
vercel deploy
```

## Security Notes

- TradingView session credentials are stored in SQLite (use a secrets manager in production)
- Admin routes should be protected with authentication in production
- Webhook signatures are validated using Standard Webhooks spec
