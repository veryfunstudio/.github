# 架构治理 · 审计结论（020_veryfunstudio-dotgithub）

> 2026-11-28 系统性架构降熵巡检结论：**本仓库已达治理目标态，无需重构批次。**

## 审计范围与结论

- 工具链：tools/check.mjs（profile 双语链接与 artwork 时效校验）+
  tools/contract.test.mjs（资产引用覆盖 HTML 图与本地字体、bilingual artwork 便携性），
  合计 85 行，`pnpm run check` 全绿。
- 资产：assets-manifest.json 契约管理 10 件 veryfun-20261029 图稿；
  ASSETS.md 记录来源与再生方式。
- 仓库卫生：.github/workflows/checks.yml 在 push/PR 上跑同一 check；.nvmrc 钉版。
- profile/README.md（82 行）为 org 档案正文，双语链接由 check.mjs 校验——
  内容与校验闭环，无漂移面。

## 维持约定

- 更换 artwork 时必须同步 assets-manifest.json 与 contract.test.mjs 的计数断言（已有测试锁定）。
- profile 内外链（站点、法律页）由 check.mjs 校验可达性口径，修改前先跑 check。
