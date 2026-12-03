# ShipMate API — Cloudflare Workers + D1

Serverless 24/7 cloud API for the ShipMate website (runs on Cloudflare's global edge network with Cloudflare D1 SQLite database — no local MySQL or PC required).

## Features Included
- Admin login, Remember Me (30-day vs 12-hour token), token verification (`/api/admin/me`), and logout token removal
- 6-digit email verification password reset (via Resend HTTPS API)
- Full CRUD for **Users & Staff**, **Library Forms**, **Blog Posts**, **Email Inquiries** (HazDox, Kit Quotes, Contact), and **Email Settings**
- Automatic seeding on first request: 4 default staff users (`admin` / `shipmate2026`), 16 sample compliance forms, and 9 blog posts
- File uploads (`POST /api/uploads/image`, `POST /api/uploads/video`, form images/PDFs) served from `GET /uploads/...` via optional **Cloudflare R2** (or built-in **D1 fallback** up to 1.5 MB with zero extra setup)

---

## Deploy in 5 Minutes

### 1. Install Wrangler & Log In to Cloudflare
```bash
cd cloudflare-api
npm install
npx wrangler login
```

### 2. Create Your Cloudflare D1 Database
```bash
npx wrangler d1 create shipmate_db
```
Copy the `database_id` printed in your terminal and paste it into `cloudflare-api/wrangler.toml`:
```toml
[[d1_databases]]
binding = "DB"
database_name = "shipmate_db"
database_id = "PASTE-YOUR-DATABASE-ID-HERE"
```

### 3. Initialize the Database Schema
```bash
npm run db:init:remote
```

### 4. (Optional) Set Production Secrets
```bash
# Change default initial admin password (used when seeding an empty database)
npx wrangler secret put ADMIN_PASS

# Optional: Resend API key (free at resend.com) for live email delivery & password reset codes
npx wrangler secret put RESEND_API_KEY
```

### 5. Deploy the Worker
```bash
npm run deploy
```
Cloudflare prints your live API URL, e.g.:
```
https://shipmate-api.<your-subdomain>.workers.dev
```
Test it by visiting `https://shipmate-api.<your-subdomain>.workers.dev/api/health`.

### 6. Connect Your Vercel Frontend
1. Open your project in **Vercel** → **Settings** → **Environment Variables**.
2. Add:
   - **Key:** `VITE_API_URL`
   - **Value:** `https://shipmate-api.<your-subdomain>.workers.dev` (no trailing slash)
3. Redeploy your Vercel site — all public forms, library documents, blog posts, and `/admin` now talk directly to your Cloudflare Workers + D1 server 24/7!

---

## Local Development with Cloudflare Workers + D1
```bash
cd cloudflare-api
npm run db:init:local
npm run dev
```
Then in another terminal at the project root:
```bash
# PowerShell
$env:VITE_DEV_API_TARGET="http://localhost:8787"
npm run dev
```

## Optional: Enable Cloudflare R2 for Large PDFs & Videos (> 1.5 MB)
```bash
cd cloudflare-api
npx wrangler r2 bucket create shipmate-uploads
```
Uncomment the `[[r2_buckets]]` block in `cloudflare-api/wrangler.toml` and run `npm run deploy`.
