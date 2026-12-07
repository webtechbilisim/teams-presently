<p align="center">
  <img src="docs/logo.png" width="96" alt="Presently logo" />
</p>

<h1 align="center">Presently</h1>

<p align="center">
  <b>Your team, live.</b> A top-down org chart with real-time Teams presence, right inside Microsoft Teams.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-5B5FC7.svg"></a>
  <img alt="No backend" src="https://img.shields.io/badge/backend-none-6BB700.svg">
  <img alt="Languages" src="https://img.shields.io/badge/i18n-EN%20%7C%20TR-F8D22A.svg">
  <a href="README.tr.md"><img alt="Türkçe" src="https://img.shields.io/badge/docs-Türkçe-C4314B.svg"></a>
</p>

<p align="center">
  <img src="docs/screenshot-chart.png" alt="Presently org chart with live presence" width="900" />
</p>

---

Open Presently in Teams and you immediately see **the people who report to you, directly or indirectly**, laid out as a clean org chart. Each card shows whether that person is available, in a meeting, presenting, away or out of office, and the chart updates on its own.

There's nothing for users to configure. **Everyone signs in with their own Teams account**, and Presently works out the rest from that sign-in: who you are, your tenant, your language and therefore whose team to show.

## ✨ Features

- **Your reporting line, automatically.** The signed-in user is always the root of the chart. Managers see their whole organization, team leads see their team, and individual contributors see just themselves.
- **Live presence.** Statuses include Available, Busy, In a meeting, In a call, Presenting, Do not disturb, Away, Out of office and Offline. The colour strip on each card shows the status at a glance.
- **Team pulse.** Every manager card shows how many people in that team are online, for example `7/10 online`.
- **Built to scale.** Teams are collapsible, large flat teams fold into a compact grid, and you can zoom (Ctrl + wheel) or drag to pan.
- **Search and status filters** keep each match's reporting path visible.
- **Department view** as an alternative layout.
- **One-click actions:** chat, call or e-mail from any person's card.
- **Follows the Teams theme** (light, dark and high contrast) and the **Teams language**.
- **Zero backend.** Presently is a static site that runs entirely in the browser. It uses Nested App Authentication inside Teams, so users sign in silently with no pop-ups.
- **Privacy-friendly.** Data goes straight from the user's browser to Microsoft Graph. Nothing is stored or proxied.

| Dark theme | Department view |
|---|---|
| ![Dark theme](docs/screenshot-chart-dark.png) | ![Department view](docs/screenshot-departments.png) |

## 🚀 Try it in 10 seconds

```bash
git clone https://github.com/<you>/presently.git
cd presently/web && python3 -m http.server 8080
```
Then open <http://localhost:8080/?demo=1> to see it with sample data. Add `&theme=dark` or `&lang=tr` to try the theme and language options.

## 🏢 Install in your organization

You need a Microsoft 365 tenant and someone who can grant admin consent.

**1. Host the `web/` folder over HTTPS.** Any static host works: Azure Static Web Apps, GitHub Pages, Cloudflare Pages, Netlify or nginx. There is no build step.

**2. Register an app in Microsoft Entra ID.**
- *App registrations → New registration*, then add the **Single-page application** platform with these redirect URIs:
  - `https://<your-domain>/redirect.html`
  - `brk-multihub://<your-domain>` (enables silent sign-in inside Teams)
- *API permissions → Microsoft Graph → Delegated:* `User.Read`, `User.Read.All`, `Presence.Read.All`
- Click **Grant admin consent**.

**3. Paste the client ID into `web/config.js`.** This is the only required setting:
```js
window.APP_CONFIG = { clientId: "<application-client-id>" };
```

**4. Build the Teams package and upload it:**
```bash
./scripts/package.sh <your-domain> <application-client-id> "Your Company"
# → build/presently-teams.zip
```
Upload the zip in the **Teams admin center** under *Teams apps → Manage apps → Upload*. You can then pin it for everyone with a setup policy. For a personal test, use *Apps → Manage your apps → Upload a custom app* instead.

> 💡 **Serving several organizations from one deployment?** Register the Entra app as **multi-tenant**. Presently reads each user's tenant from their Teams session, so other organizations only need to grant admin consent.

### Optional settings (`web/config.js`)

| Key | Default | What it does |
|---|---|---|
| `clientId` | `""` | Entra application (client) ID. Leave it empty for demo mode. |
| `presenceRefreshSeconds` | `30` | How often presence is polled. |
| `orgRefreshMinutes` | `30` | How often the reporting tree is reloaded. |
| `maxDepth` | `6` | How many levels below the signed-in user are loaded. |
| `loadPhotos` | `true` | Lazy-load profile photos. |

Tenant, user, chart root and language are **not** settings. They always come from the user's own sign-in.

## 🧠 How it works

```
Teams client ──getContext()──▶ user id · tenant id · locale · theme
     │
     └─ NAA / MSAL ──▶ Microsoft Entra ID (delegated token for the signed-in user)
                          │
                          ├─ GET  /me + /users/{id}/directReports  (batched)   → reporting tree
                          ├─ POST /communications/getPresencesByUserId (≤650) → live presence
                          └─ GET  /users/{id}/photos/64x64/$value  (lazy)      → avatars
```

## 📌 Good to know

- The chart is built from the **Manager** attribute in Entra ID. If someone's manager isn't set, they won't appear under anyone.
- Presence is polled, not pushed, which keeps the app free of a backend. Graph presence can lag the Teams client by a few seconds.
- Only users in the signed-in user's own tenant are shown.
- The `clientId` is not a secret. Single-page app client IDs are public by design, and no client secret is used anywhere.

## 🗺️ Roadmap ideas

- Export the chart as PNG or PDF
- Show local time and working hours for distributed teams
- Optionally show your manager and peers above you in the chart
- Real-time updates via Graph change notifications (optional backend)
- More languages (see [CONTRIBUTING.md](CONTRIBUTING.md))

## 🤝 Contributing

Issues and pull requests are welcome. Adding a language only takes one file: see [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 License

[MIT](LICENSE). Bundled third-party libraries are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

<sub>Microsoft, Microsoft Teams and Microsoft Entra are trademarks of the Microsoft group of companies. Presently is an independent open-source project and is not affiliated with or endorsed by Microsoft.</sub>
