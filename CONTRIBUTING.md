# Contributing to Presently

Thanks for helping. Presently is intentionally small: plain HTML, CSS and JavaScript with no build step. Please keep it that way.

## Run locally

```bash
cd web && python3 -m http.server 8080
# http://localhost:8080/?demo=1          sample data
# http://localhost:8080/?demo=1&lang=tr  force a language
# http://localhost:8080/?demo=1&theme=dark
```

Demo mode needs no Microsoft 365 tenant. To test against real data, follow the setup in the README and use your own Entra app registration.

## Add a language

1. Open `web/i18n.js`.
2. Copy the `en` block, translate every value and register it under its two-letter ISO code, for example `de` or `fr`. Keep the `{placeholders}` as they are.
3. Optionally add `appPackage/<lang>.json` (copy `tr.json`) and list it in `localizationInfo` in `appPackage/manifest.json`, so the Teams store listing is translated too.
4. Check the result with `?demo=1&lang=<code>`.

The UI picks the language from the Teams client locale and falls back to English.

## Pull requests

- Keep changes focused. One feature or fix per PR.
- No frameworks or bundlers. If you add a dependency, vendor it in `web/vendor/` and add it to `THIRD_PARTY_NOTICES.md`.
- Escape anything that comes from Microsoft Graph before putting it into HTML (use `esc()`).
- Include a screenshot for UI changes.

## Reporting issues

Please include your Teams client (desktop, web or mobile), browser, what you expected and what happened. Never paste access tokens or personal data from your tenant.
