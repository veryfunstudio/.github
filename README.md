# VeryFun Studio on GitHub

[English profile](profile/README.md) · [简体中文](profile/README.zh-CN.md)

Visitors should be able to try a puzzle, browse a game and reach support in either language. Keep the main actions usable with a keyboard, on a narrow screen and without images.

## Maintaining the profile

- Edit the [game data](tools/studio.mjs), [copy](tools/profile.mjs) or [artwork source](tools/cover.mjs). Regenerate both editions together and review the resulting changes.
- Use the [project commands](package.json) to check the local build, the [studio and store listings](tools/verify-site.mjs) and the [public result](tools/verify-published.mjs). Treat a failed network check as unresolved until the destination has been verified.
- Keep [artwork provenance](ASSETS.md) and [maintenance rules](docs/governance/maintenance.md) in scope when reviewing a change. Follow the [security policy](SECURITY.md) when reporting a vulnerability.
