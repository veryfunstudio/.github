import { covers, cover } from "./cover.mjs";
import { site, source, studio, games, boards, marked, tiles, directions, firstBlocker } from "./studio.mjs";

const copy = {
  en: {
    language: "**English** · [简体中文](README.zh-CN.md)",
    start: "▶ Play now",
    alt: "VeryFun Studio. Play Arrow Out on the web. The top arrow points down at a tile, the left arrow points down at two empty spaces, and the right arrow faces a tile on its left.",
    prompt: "Which numbered arrow can slide straight off the board?",
    choose: "Pick a move to see what happens.",
    locations: ["Top", "Left edge", "Right edge"],
    answer: {
      C2: "The yellow arrow just below blocks the way. Try an arrow with empty spaces ahead.",
      clear: "Yes! Slide it down. The purple arrow beside it can now slip out to the left, followed by the one in the middle.",
      D3: "The green arrow blocks the way. It points up, but it still occupies the square you need.",
    },
    play: `Play ${boards} boards →`,
    note: "No download.",
    bio: "We’re an independent game studio. We make puzzles you can play while you wait for the bus.",
    catalog: "Browse Android games",
    explore: "Game details",
    store: "Google Play",
    by: "Listed by",
    arrow: "Look for a clear path. Slide one arrow away and see which ones it frees.",
    nova: "Find two matching tiles with a free side. Large faces and a green felt board make it easy to take your time.",
    tile: "Collect three of a kind to clear space in your tray. Each layer hides another set of matches.",
    images: {
      arrow: "Official Arrow Out preview. Colored paths form a sailboat on a dark board.",
      nova: "Official Nova Mahjong preview. Stacked tiles on green felt with the words Large Tiles.",
      tile: "Official Tile Journey preview. Fruit and vegetable tiles above a collection tray in a sunny valley.",
    },
    info: "About the web puzzle and Android previews",
    provenance: "The numbered board shows the opening of our browser puzzle. The Android images link to official game pages and may include promotional text. Check each Google Play listing for availability, ads, purchases and data practices.",
    about: "About us",
    contact: "Contact & support",
    source: "Website source",
  },
  zh: {
    language: "[English](README.md) · **简体中文**",
    start: "▶ 在线试玩",
    alt: "VeryFun Studio。点击试玩 Arrow Out。顶部箭头向下，紧贴另一块牌。左侧箭头向下，前方有两个空格。右侧箭头向左，紧贴另一块牌。",
    prompt: "三个带编号的箭头里，哪个能直接滑出棋盘？",
    choose: "选一步，展开看看。",
    locations: ["顶部", "左侧", "右侧"],
    answer: {
      C2: "下方的黄色箭头挡住了去路。找找前面都是空格的箭头。",
      clear: "答对了！把它向下滑出棋盘，旁边的紫色箭头就能向左滑出。接着，中间那支也能走了。",
      D3: "绿色箭头挡在左边。它虽然朝上，却占着这一步要经过的格子。",
    },
    play: `试玩 ${boards} 关 →`,
    note: "不限时，免下载。",
    bio: "我们是一家独立游戏工作室，喜欢做等车时也能玩上一局的小谜题。",
    catalog: "浏览 Android 游戏",
    explore: "游戏详情",
    store: "前往 Google Play",
    by: "商店开发者",
    arrow: "沿着箭头找出口，滑走一块，看看又给谁让出了路。",
    nova: "找两张相同的麻将牌，每张牌的左边或右边都要留空。绿毡上牌面清晰，慢慢找就好。",
    tile: "把三块图案相同的牌放进收集槽，就能给下一组腾出位置。揭开一层，再找下一层。",
    images: {
      arrow: "Arrow Out 官方预览。深色棋盘上的彩色箭头组成一艘帆船。",
      nova: "Nova Mahjong 官方预览。绿毡上叠放着麻将牌，底部有大牌面宣传文字。",
      tile: "Tile Journey 官方预览。阳光下的山谷里，果蔬牌块下方是收集槽。",
    },
    info: "关于网页试玩和 Android 游戏预览",
    provenance: "带编号的棋盘展示网页试玩的第一关。下方的 Android 游戏图片会打开对应的官方介绍页，部分图片含宣传文字。可下载地区、广告、内购和数据处理信息以各自的 Google Play 页面为准。",
    about: "关于我们",
    contact: "联系与支持",
    source: "官网源码",
  },
};

function picture(href, alt, fallback, options) {
  const sources = options.map(([media, name]) => `  <source media="${media}" srcset="../${name}">`);
  return `<p><a href="${href}"><picture>
${sources.join("\n")}
  <img src="../${fallback}" width="100%" alt="${alt}">
</picture></a></p>`;
}

function masthead(lang) {
  const image = (layout, theme) => covers.find((c) => c.layout === layout && c.theme === theme).path;
  return picture(site, lang.alt, image("desktop", "light"), [
    ["(max-width: 600px) and (prefers-color-scheme: dark)", image("mobile", "dark")],
    ["(max-width: 600px)", image("mobile", "light")],
    ["(prefers-color-scheme: dark)", image("desktop", "dark")],
  ]);
}

function choices(lang) {
  const board = tiles();
  return marked.map((id, i) => {
    const move = board.find((tile) => tile.id === id);
    const block = firstBlocker(board, id);
    const response = lang.answer[block?.square ?? "clear"];
    if (!response) throw Error("Review this move before publishing");
    return `<details>
<summary>${["①", "②", "③"][i]}　${lang.locations[i]}　${directions[move.direction].glyph}</summary>

${response}

</details>`;
  }).join("\n\n");
}

function product(game, lang) {
  const images = picture(game.page, lang.images[game.key], game.feature, [["(max-width: 600px)", game.preview]]);
  return `### ${game.title}

${lang[game.key]}

[${lang.explore}](${game.page}) · [${lang.store}](${game.store})<br>
${lang.by} ${game.developer}

${images}`;
}

export function profile(locale) {
  const lang = copy[locale];
  const shortcuts = games.map((game) =>
    `[${(game.key === "nova" ? "Nova Mahjong" : game.title).replaceAll(" ", "&nbsp;")}](#${game.title.toLowerCase().replaceAll(" ", "-")})`);
  return `${lang.language} · [${lang.start}](${site})

${masthead(lang)}

**${lang.prompt}** ${lang.choose}

${choices(lang)}

**[${lang.play}](${site})**　${lang.note}

## VeryFun Studio

${lang.bio}

${shortcuts.join(" · ")}

${games.map((game) => product(game, lang)).join("\n\n")}

<details>
<summary>${lang.info}</summary>

${lang.provenance}

</details>

---

[${lang.catalog}](${studio.games}) · [${lang.about}](${studio.about}) · [${lang.contact}](${studio.contact}) · [${lang.source}](${source})
`;
}

export function publication() {
  return new Map([
    ["profile/README.md", profile("en")],
    ["profile/README.zh-CN.md", profile("zh")],
    ...covers.map((spec) => [spec.path, cover(spec)]),
  ]);
}
