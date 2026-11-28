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

## 2. Cloudflare: deploy from GitHub (first deploy) — done ✓

Live at https://kpibeam.kpibeam.workers.dev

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

## 3. Database (Cloudflare D1)

1. Cloudflare dashboard → left sidebar **Storage & databases** → **D1 SQL database** → **Create database**.
2. Name: `kpibeam-db`. Location: leave on automatic. Click **Create**.
3. On the database page, copy the **Database ID** (looks like `a1b2c3d4-...`) and send it to Claude.
   It is not a secret. Claude puts it in `wrangler.jsonc`.

The tables are created automatically on every deploy (`npm run deploy:ci` runs the migrations first).

### Change the deploy command (once)
Workers & Pages → **kpibeam** → **Settings** → **Build** → **Build configuration** → edit:
- Deploy command: `npm run deploy:ci`
- Save.

## 4. Secrets

Workers & Pages → **kpibeam** → **Settings** → **Variables and Secrets** → **Add**. For each row choose
type **Secret**, paste the value, **Deploy**.

| Name | Value | Needed for |
|---|---|---|
| `BETTER_AUTH_SECRET` | any random text, 32+ characters (use a password generator) | login (required) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from section 5 | "Continue with Google" (optional) |
| `RESEND_API_KEY` | from section 6 | password-reset emails |
| `META_APP_SECRET`, `TOKEN_ENCRYPTION_KEY` | *(later — Meta step)* | |

Never paste secrets into chat, GitHub, or code. Developers can use `npx wrangler secret put NAME` instead.

## 5. Google login (optional — the button only appears once this is set)

1. Go to **console.cloud.google.com** → top bar project picker → **New project** → name `KPIBEAM` → **Create**.
2. Menu → **APIs & Services** → **OAuth consent screen** (may be called **Google Auth Platform**) → **Get started**.
   App name `KPIBEAM`, support email = yours, audience **External**, contact email = yours → **Create**.
3. **Clients** (or **Credentials** → **Create credentials** → **OAuth client ID**) → type **Web application**,
   name `KPIBEAM web`.
4. **Authorized JavaScript origins**: `https://kpibeam.kpibeam.workers.dev` (later also `https://app.kpibeam.com`).
5. **Authorized redirect URIs**: `https://kpibeam.kpibeam.workers.dev/api/auth/callback/google`
   (later also `https://app.kpibeam.com/api/auth/callback/google`).
6. **Create**. Copy the **Client ID** and **Client secret** into the two secrets from section 4.
7. **Audience** → **Publish app** so anyone can sign in (only basic profile/email is requested, no review needed).

## 6. Email for password resets (Resend)

1. Sign up at **resend.com**.
2. **API Keys** → **Create API key** → name `kpibeam`, permission **Sending access** → copy the key into the
   `RESEND_API_KEY` secret (section 4).
3. Until you own a domain, Resend only delivers to **your own** email address (sender `onboarding@resend.dev`).
4. After buying kpibeam.com: Resend → **Domains** → **Add domain** → `kpibeam.com` → add the DNS records it shows
   in Cloudflare → **Verify**. Then Claude changes `EMAIL_FROM` to `KPIBEAM <hello@kpibeam.com>`.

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
