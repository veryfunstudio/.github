# VeryFun Studio organization profile

`profile/README.md` is the published English organization page; `profile/README.zh-CN.md` is its Chinese edition. Both use the same ten responsive light/dark and game-preview assets in `assets/veryfun-20261029/`. Navigation remains native GitHub links.

## Verification and publishing

```sh
npm run check
```

The checker needs only the Node version in `.nvmrc`. It verifies both language editions, image alternatives, local assets and the committed SHA-256 inventory. After reviewing an intentional artwork change, run `node tools/check.mjs --write-manifest` and check again.

Push verified changes to the default branch to publish the GitHub organization profile. No separate web server or image exporter is required. [ASSETS.md](ASSETS.md) describes source material; [SECURITY.md](SECURITY.md) defines vulnerability reporting.
