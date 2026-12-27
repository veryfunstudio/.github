import assert from "node:assert/strict";
import test from "node:test";
import { site, games, tiles, firstBlocker, marked, directions, opening } from "./studio.mjs";
import { canonical, readPublic, verifyBoard, verifyCatalog, verifyProduct, verifyStore } from "./verify-site.mjs";

const board = tiles();
const [arrow, nova, tile] = games;

test("the three marked moves have exactly one exit and clearing it opens the adjacent tile", () => {
  assert.equal(board.length, 13);
  assert.deepEqual(marked.map((id) => board.find((item) => item.id === id).square), ["C1", "A3", "E3"]);
  assert.deepEqual(marked.map((id) => firstBlocker(board, id)?.square ?? null), ["C2", null, "D3"]);
  assert.equal(firstBlocker(board, 11).square, "A3");
  const next = board.filter((entry) => entry.id !== 10);
  assert.equal(firstBlocker(next, 11), null);
  assert.equal(firstBlocker(next, 12).square, "B3");
  assert.equal(firstBlocker(board, 8), null);
  assert.equal(firstBlocker(board, 22), null);
  assert.throws(() => firstBlocker(board, 1), /No arrow/);
  assert.throws(() => tiles(opening.slice(1)), /Invalid board/);
  assert.throws(() => tiles(["..?.!", ...opening.slice(1)]), /Invalid board/);
});

test("the opening can be finished from the advertised start", () => {
  let remaining = [...board];
  const order = [10, 11, 12];
  while (remaining.length) {
    const id = order.shift() ?? remaining.find((entry) => !firstBlocker(remaining, entry.id))?.id;
    assert.notEqual(id, undefined);
    assert.equal(firstBlocker(remaining, id), null);
    remaining = remaining.filter((entry) => entry.id !== id);
  }
  assert.deepEqual(tiles(), board);
});

function puzzle() {
  return `<section class="stage"><section aria-label="Arrow Out web puzzle" data-board="0">
    <span>Board 01 / 03</span><h2>First light</h2>
    ${board.map(({ id, direction, x, y, square }) =>
      `<div data-direction="${direction}"><button data-tile="${id}" aria-label="${square} · ${directions[direction].label}, column ${x + 1}, row ${y + 1}"></button></div>`
    ).join("")}
  </section></section>`;
}

test("detects stale, hidden, duplicate, relocated or reversed arrows on the same-sized board", () => {
  const original = puzzle();
  verifyBoard(original);
  for (const broken of [
    "", original + original, `<script>${original}</script>`, original.replace("01 / 03", "01 / 04"),
    original.replace('data-board="0"', 'data-board="1"'), original.replace("First light", "New level"),
    original.replace("data-board", "hidden data-board"), original.replace("data-board", 'aria-hidden="true" data-board'),
    original.replace('data-direction="D"', 'data-direction="U"'), original.replace("C1 · down", "C1 · up"),
    original.replace('data-tile="10"', 'data-tile="11"'), original.replace('data-tile="2"', ""),
  ]) assert.throws(() => verifyBoard(broken));
});

function card(game, link = game.store) {
  return `<article id="game-${game.slug}"><h3>${game.title}</h3><a href="/games/${game.slug}">Details</a><a href="${link}">Google Play</a></article>`;
}

test("a swap of two correct packages fails even though both links exist on the page", () => {
  verifyCatalog(card(tile) + card(nova) + card(arrow));
  assert.throws(() => verifyCatalog(card(arrow, tile.store) + card(nova) + card(tile, arrow.store)));
  assert.throws(() => verifyCatalog(card(arrow) + card(nova)));
  assert.throws(() => verifyCatalog(card(arrow) + card(nova) + card(tile) + card(tile)));
  assert.throws(() => verifyCatalog(card(arrow).replace('href="/games/', 'href="https://example.invalid/games/') + card(nova) + card(tile)));
  assert.throws(() => verifyCatalog(card(arrow, arrow.store + "&ref=bad") + card(nova) + card(tile)));
});

test("related cards cannot stand in for the main product button or canonical path", () => {
  const link = (name, url) => `<a href="${url}" aria-label="Get ${name} on Google Play">Get</a>`;
  const header = `<h1>${nova.title}</h1>`;
  verifyProduct(header + link(nova.title, nova.store) + link(tile.title, tile.store), nova);
  assert.throws(() => verifyProduct(header + link(nova.title, tile.store) + link(tile.title, nova.store), nova));
  assert.throws(() => verifyProduct(header + link(nova.title, nova.store).repeat(2), nova));
  assert.throws(() => verifyProduct(link(nova.title, nova.store), nova));
  const tag = `<link href="${nova.page.slice(0, -1)}" rel="canonical"/>`;
  canonical(tag, nova.page);
  assert.throws(() => canonical(tag, arrow.page));
  assert.throws(() => canonical(tag + tag, nova.page));
});

test("checks the store's displayed developer independently for each game", () => {
  const listing = (title, publisher) =>
    `<h1><span>${title}</span></h1><a href="/store/apps/dev?id=123"><span>${publisher}</span></a>`;
  verifyStore(listing("Arrow Out：Puzzle Game", "Veryfun Studio"), arrow);
  verifyStore(listing("Tile Journey: Triple Match", "Veryfun Studio"), tile);
  verifyStore(listing("Nova Mahjong For Seniors", "Mint XX Games"), nova);
  assert.throws(() => verifyStore(listing(nova.title, "Veryfun Studio"), nova));
  assert.throws(() => verifyStore(listing("Arrow Outside", "Veryfun Studio"), arrow));
  assert.throws(() => verifyStore(listing(nova.title, "Unknown") + listing(tile.title, nova.developer), nova));
  assert.throws(() => verifyStore("<h1>Access denied</h1>", tile));
});

test("verification rejects redirects, failed requests, and unexpected responses", async () => {
  const ok = { status: 200, url: site };
  const response = await readPublic(site, async (url, config) => {
    assert.equal(config.redirect, "error");
    assert.equal(config.signal.aborted, false);
    assert.equal(url, site);
    return ok;
  });
  assert.equal(ok, response);
  for (const broken of [{ ...ok, url: nova.page }, { ...ok, status: 404 }, { ...ok, status: 302 }])
    await assert.rejects(readPublic(site, async () => broken));
  await assert.rejects(readPublic(site, async () => { throw Error("unavailable"); }), /unavailable/);
});
