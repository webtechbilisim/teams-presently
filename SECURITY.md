# Security policy

Presently runs in your users' browsers with their Microsoft Graph tokens, so we take security reports seriously.

## Reporting a vulnerability

**Please do not open a public issue.** Report it privately through GitHub instead:
[**Report a vulnerability**](https://github.com/webtechbilisim/teams-presently/security/advisories/new) (Security tab → *Report a vulnerability*).

Include what you found, how to reproduce it and what an attacker could do with it. Never include real tokens or personal data from a tenant.

We aim to acknowledge reports within a few working days and will keep you updated until a fix is released. With your permission, we credit reporters in the advisory.

## Supported versions

Only the latest code on `main` is supported. It is what the shared deployment at <https://webtechbilisim.github.io/teams-presently/> serves, so a fix merged into `main` reaches every organization using the shared site right away. If you host your own copy, update it from `main` when an advisory is published.

## Scope

In scope: the code in this repository (`web/`, `appPackage/`, `scripts/`) and the shared deployment.
Out of scope: Microsoft Teams, Microsoft Entra ID, Microsoft Graph and GitHub Pages themselves. Report those to their vendors.
