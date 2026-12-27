export const site = "https://veryfunstudio.github.io/";
export const source = "https://github.com/veryfunstudio/veryfunstudio.github.io";
export const studio = { games: site + "games/", about: site + "about/", contact: site + "contact/" };

function game(key, slug, title, packageId, developer, screenshot) {
  return {
    key, slug, title, packageId, developer,
    page: `${studio.games}${slug}/`,
    store: `https://play.google.com/store/apps/details?id=${packageId}`,
    screenshot: `${site}screenshots/${slug}/${screenshot}.jpg`,
    preview: `assets/veryfun-20261029/${key}-gameplay.jpg`,
    feature: `assets/veryfun-20261029/${key}-feature.svg`,
  };
}

export const games = [
  game("arrow", "arrow-out", "Arrow Out", "com.veryfuncompany.kittyescape", "Veryfun Studio", "02-sailboat"),
  game("nova", "nova-mahjong", "Nova Mahjong For Seniors", "com.veryfuncompany.mahjongjourney", "Mint XX Games", "03-large-tiles"),
  game("tile", "tile-journey", "Tile Journey", "com.veryfun.tilejourney", "Veryfun Studio", "02-fruit-valley"),
];

export const opening = ["..D..", ".DRU.", "DLLUL", ".RRU.", "..R.."];
export const boards = 3;
export const marked = [2, 10, 14];
export const directions = {
  U: { dx: 0, dy: -1, label: "up", turn: 0, glyph: "↑" },
  D: { dx: 0, dy: 1, label: "down", turn: 180, glyph: "↓" },
  L: { dx: -1, dy: 0, label: "left", turn: -90, glyph: "←" },
  R: { dx: 1, dy: 0, label: "right", turn: 90, glyph: "→" },
};

export function tiles(rows = opening) {
  if (rows.length !== 5 || rows.some((row) => !/^[UDLR.]{5}$/.test(row))) throw Error("Invalid board");
  return [...rows.join("")].flatMap((direction, id) => {
    if (direction === ".") return [];
    const x = id % 5, y = Math.floor(id / 5);
    return [{ id, direction, x, y, square: String.fromCharCode(65 + x) + (y + 1) }];
  });
}

export function firstBlocker(board, id) {
  const tile = board.find((opt) => opt.id === id);
  if (!tile) throw Error(`No arrow at ${id}`);
  const { dx, dy } = directions[tile.direction];
  let x = tile.x, y = tile.y;
  while (true) {
    x += dx;
    y += dy;
    if (x < 0 || x >= 5 || y < 0 || y >= 5) return null;
    const next = board.find((item) => item.x === x && item.y === y);
    if (next) return next;
  }
}
