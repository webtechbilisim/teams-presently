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

## How changes get in

`main` is protected: nobody pushes to it directly, and its history can't be rewritten or deleted. Every change, including the maintainers' own, goes through a pull request.

1. **Discuss first for anything big.** Open an issue or a [discussion](https://github.com/webtechbilisim/teams-presently/discussions) so we can agree on the approach before you write code.
2. **Fork the repository** and create a branch from `main`, e.g. `fix/photo-loading` or `feat/german`.
3. **Open a pull request** against `main` and fill in the template.
4. **CI must pass.** The `checks` job verifies JavaScript syntax, that every language has the same keys as English, the manifest JSON, and that `scripts/package.sh` builds a complete package.
5. **A maintainer reviews it** (see `.github/CODEOWNERS`). All review conversations must be resolved, and new commits after an approval need a fresh review.
6. **Squash merge.** Each pull request lands as one commit on `main`, and its branch is deleted.

Merging into `main` deploys `web/` to the shared site (<https://webtechbilisim.github.io/teams-presently/>) within a minute, for every organization that uses it. That's why reviews look closely at anything that touches sign-in, tokens or Microsoft Graph calls.

## Pull request guidelines

- Keep changes focused. One feature or fix per PR.
- No frameworks or bundlers. If you add a dependency, vendor it in `web/vendor/` and add it to `THIRD_PARTY_NOTICES.md`.
- Escape anything that comes from Microsoft Graph before putting it into HTML (use `esc()`).
- Don't ask for new Microsoft Graph permissions unless there is no other way. Every organization would have to grant them again.
- Include a screenshot for UI changes.

## Security

Never report a vulnerability in a public issue. See [SECURITY.md](SECURITY.md).

By taking part you agree to follow the [code of conduct](CODE_OF_CONDUCT.md).

## Reporting issues

Please include your Teams client (desktop, web or mobile), browser, what you expected and what happened. Never paste access tokens or personal data from your tenant.
