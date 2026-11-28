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

### Queues (background sync)
Storage & databases (or Compute) → **Queues** → **Create queue**: `kpibeam-sync`, then `kpibeam-sync-dlq`
(Jurisdiction: None). They show "Inactive" until the app is deployed with them.

If syncs fail with "exceeded CPU" errors in the logs, upgrade to **Workers Paid** (section 2d).

## 4. Secrets

Workers & Pages → **kpibeam** → **Settings** → **Variables and Secrets** → **Add**. For each row choose
type **Secret**, paste the value, **Deploy**.

| Name | Value | Needed for |
|---|---|---|
| `BETTER_AUTH_SECRET` | any random text, 32+ characters (use a password generator) | login (required) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from section 5 | "Continue with Google" (optional) |
| `RESEND_API_KEY` | from section 6 | password-reset emails |
| `META_APP_SECRET` | Meta app secret (section 7) | Meta connect |
| `ADMIN_EMAILS` | your login email (comma-separate several) | owner-only /admin page |
| `TOKEN_ENCRYPTION_KEY` | any random text, 32+ characters. Never change it | Meta connect |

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

## 7. Meta app

KPIBEAM uses **one** Meta app (yours). Clients never touch developers.facebook.com: they click "Connect Meta" and
approve in the normal Facebook window.

1. developers.facebook.com → **My Apps** → **Create app** → name `KPIBEAM` → use case
   **Create & manage ads with Marketing API** → connect your Business portfolio → create.
2. **Use cases** → Customize the Marketing API use case → **Permissions and features** → make sure **ads_read** is
   added. Leave `ads_management` and `business_management` off.
3. **App settings → Basic**: App domain `kpibeam.kpibeam.workers.dev`; Privacy policy URL `…/privacy`; Terms URL
   `…/terms`; User data deletion → **Data deletion callback URL** `https://kpibeam.kpibeam.workers.dev/api/meta/data-deletion`
   (or the instructions URL `…/data-deletion`); category Business and pages; icon `public/brand/android-chrome-512x512.png`.
4. **Facebook Login for Business → Settings**:
   - Valid OAuth Redirect URIs: `https://kpibeam.kpibeam.workers.dev/api/meta/callback`
   - Deauthorize callback URL: `https://kpibeam.kpibeam.workers.dev/api/meta/deauthorize`
5. **Facebook Login for Business → Configurations → Create**: name `KPIBEAM read ads`, token type
   **User access token**, assets **Ad accounts**, permission **ads_read**. Copy the **Configuration ID**.
6. Not secret (Claude puts them in `wrangler.jsonc`): **App ID** `1155178510709512`, **Configuration ID** `1152096697192744`.
7. Secrets in Cloudflare (section 4): `META_APP_SECRET` (App settings → Basic → App secret → Show) and
   `TOKEN_ENCRYPTION_KEY` (32+ random characters; **never change it** or every connection must reconnect).

### Testing before Meta approval
While the app is unpublished, only people with a role on the app can connect: **App roles → Roles → Add people →
Tester** (they must accept the invite at developers.facebook.com/requests).

### Going live (App Review)
1. **Business Verification**: Business portfolio → Start verification (company documents). Days to weeks.
2. **Become a Tech Provider** (dashboard prompt), then **App Review** → request **Advanced Access** for `ads_read`
   and the **Ads Management Standard Access** tier if offered.
3. Meta asks for a screencast: sign up → Connect Meta → choose accounts → dashboard showing numbers. Explain that
   data is read-only and shown only to the account owner.
4. When approved: **Publish** the app (left menu).

## 8. Custom domain *(later)*
`kpibeam.com` (landing) and `app.kpibeam.com` (app) as custom domains on the `kpibeam` Worker.
