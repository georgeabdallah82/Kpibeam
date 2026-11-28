# KPIBEAM setup guide

Plain-language steps. You only do each part once. Parts marked *(later)* are filled in as we build those features.

---

## 1. Run it on your own computer (optional)

You need [Node.js 22 or newer](https://nodejs.org) installed.

```bash
git clone https://github.com/georgeabdallah82/Kpibeam.git
cd Kpibeam
npm install
cp .env.example .dev.vars      # local secrets file, never committed
npm run dev                    # open http://localhost:3000
```

`npm run preview` runs the app inside Cloudflare's real runtime locally (slower to start, closer to production).

---

## 2. Cloudflare: deploy from GitHub (first deploy)

Goal: every time code lands on the `main` branch, Cloudflare builds and publishes it automatically.

### 2a. Create your account
1. Go to **https://dash.cloudflare.com/sign-up** and create an account (free plan is fine for now).
2. Verify your email.

### 2b. Put the code on `main`
Claude works on a separate branch and opens a **pull request**. On GitHub:
1. Open the repository → **Pull requests** → open the KPIBEAM pull request.
2. Click **Merge pull request** → **Confirm merge**.

### 2c. Connect the repository to Cloudflare
1. In the Cloudflare dashboard, left sidebar: **Workers & Pages** (in newer dashboards it sits under **Compute**).
2. Click **Create application** → choose **Import a repository** (or "Connect to Git").
3. Click **Connect GitHub**. A GitHub window opens: install the **Cloudflare Workers and Pages** app,
   choose **Only select repositories** → pick **Kpibeam** → **Install & Authorize**.
4. Back in Cloudflare, select the **Kpibeam** repository and fill in:
   | Field | Value |
   |---|---|
   | Project name | `kpibeam` (must match exactly) |
   | Production branch | `main` |
   | Build command | `npx opennextjs-cloudflare build` |
   | Deploy command | `npx opennextjs-cloudflare deploy` |
   | Non-production branch deploy command (if shown) | `npx opennextjs-cloudflare upload` |
   | Root directory | `/` (leave empty) |
5. Click **Create and deploy** (or **Save and deploy**). The first build takes 2–4 minutes.
6. When it says **Success**, click the link that ends in `.workers.dev`. You should see
   "See the number that matters."
7. Copy that `.workers.dev` address and send it to Claude.

If the build fails: open the failed build → copy the last 30 lines of the log → send them to Claude.

### 2d. Upgrade to Workers Paid *(later, before the Meta sync step)*
Workers & Pages → **Plans** → **Workers Paid** ($5/month). Needed for login password hashing and background sync
limits.

---

## 3. Cloudflare resources *(later — database step)*
D1 database `kpibeam-db`, KV namespace `kpibeam-kv`, queues `kpibeam-sync` and `kpibeam-sync-dlq`.
Exact commands/clicks will be added here.

## 4. Secrets *(later)*
Production secrets are added with `npx wrangler secret put NAME` (or dashboard → your Worker → **Settings** →
**Variables and Secrets** → **Add** → type **Secret**). The list is in `.env.example`.

## 5. Google login *(later — auth step)*

## 6. Email for password resets (Resend) *(later — auth step)*

## 7. Meta app *(later — Meta connect step)*
Summary of what's coming:
- Create a **Business** type app at developers.facebook.com, add **Facebook Login for Business** and the
  **Marketing API**.
- While the app is in development mode, `ads_read` works for your own ad accounts and anyone you add as a tester.
- For any client to connect, Meta App Review must grant **Advanced Access to `ads_read`**. That needs:
  **Business Verification** (start now in Meta Business Settings → Security Centre; it can take days to weeks),
  a public privacy policy, terms, and a data-deletion URL (we build these pages), and a short screencast of the
  connect flow.

## 8. Custom domain *(later)*
`kpibeam.com` (landing) and `app.kpibeam.com` (app) as custom domains on the `kpibeam` Worker.
