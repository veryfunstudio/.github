import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { site, studio, games, boards, directions, tiles } from "./studio.mjs";

const visible = (html) => html.replace(/<!--[\s\S]*?-->|<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>/gi, "");
const text = (html) => visible(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((match) => match.slice(1)));
const links = (html) => [...html.matchAll(/<a\b[^>]*>/g)].map(([tag]) => attrs(tag));

export function canonical(html, url) {
  const tags = [...visible(html).matchAll(/<link\b[^>]*>/g)].map(([tag]) => attrs(tag));
  const found = tags.filter((tag) => tag.rel === "canonical").map((tag) => tag.href);
  assert.deepEqual(found, [url === site ? site : url.replace(/\/$/, "")], "Unexpected canonical page " + url);
}

export function verifyBoard(html) {
  const trial = [...visible(html).matchAll(/<section\b([^>]*\baria-label="Arrow Out web puzzle"[^>]*)>([\s\S]*?)<\/section>/g)];
  assert.equal(trial.length, 1, "Expected a visible web puzzle");
  const [, attr, body] = trial[0];
  assert.equal(attrs(attr)["data-board"], "0");
  assert.ok(!/\shidden(?:=|\s|$)|\saria-hidden="true"/.test(attr), "Puzzle is hidden");
  assert.ok(text(body).includes(`Board 01 / ${String(boards).padStart(2, "0")} First light`), "Opening level changed");
  const rendered = [...body.matchAll(/<div\b([^>]*)>\s*<button\b([^>]*\bdata-tile="[^"]+"[^>]*)>/g)];
  const actual = rendered.map(([, cell, button]) => {
    const props = attrs(button);
    return [props["data-tile"], attrs(cell)["data-direction"], props["aria-label"]];
  });
  const expected = tiles().map(({ id, direction, square, x, y }) =>
    [String(id), direction, `${square} · ${directions[direction].label}, column ${x + 1}, row ${y + 1}`]);
  assert.equal(body.match(/\bdata-tile=/g)?.length, expected.length, "Incorrect arrow count");
  assert.deepEqual(actual, expected, "Profile and playable opening disagree");
}

export function verifyCatalog(html, catalog = games) {
  const rows = [...visible(html).matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/g)];
  for (const { title, slug, page, store } of catalog) {
    const found = rows.filter(([, tag]) => attrs(tag).id === "game-" + slug);
    assert.equal(found.length, 1, `Missing or ambiguous entry for ${title}`);
    const body = found[0][2];
    assert.ok(text(body).includes(title), "Wrong title for " + slug);
    const destinations = links(body).map((tag) => new URL(tag.href, site).href);
    assert.ok(destinations.includes(page.slice(0, -1)) || destinations.includes(page), `Missing detail for ${title}`);
    assert.deepEqual(destinations.filter((href) => href.startsWith("https://play.google.com/")), [store], title);
  }
}

export function verifyProduct(html, game) {
  const body = visible(html);
  assert.equal(text(body.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? ""), game.title);
  const primary = links(body).filter((tag) => tag["aria-label"] === `Get ${game.title} on Google Play`);
  assert.deepEqual(primary.map((tag) => tag.href), [game.store], "Wrong store button for " + game.title);
}

export function verifyStore(html, game) {
  const body = visible(html);
  const heading = text(body.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/i)?.[0] ?? "").normalize("NFKC");
  const title = heading.split(":")[0].trim();
  assert.equal(title, game.title, "Unexpected Google Play listing");
  const publishers = [...body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
    .filter(([, tag]) => /^\/store\/apps\/(?:dev|developer)\?/.test(attrs(tag).href))
    .map(([, , inner]) => text(inner)).filter(Boolean);
  assert.equal(publishers[0], game.developer, "Review the Play developer for " + game.title);
}

export async function readPublic(url, request = fetch) {
  const response = await request(url, {
    redirect: "error",
    signal: AbortSignal.timeout(18000),
    headers: { "Accept-Language": "en-US,en;q=0.9" },
  });
  assert.equal(response.status, 200, "Unexpected response for " + url);
  assert.equal(response.url, url, "Unexpected destination for " + url);
  return response;
}

async function verifyLive(stores) {
  const checks = [];
  for (const url of [site, ...Object.values(studio), ...games.map((game) => game.page)]) {
    checks.push([url, async (response) => {
      const html = await response.text();
      canonical(html, url);
      if (url === site) verifyBoard(html);
      if (url === site || url === studio.games) verifyCatalog(html);
      const game = games.find((entry) => entry.page === url);
      if (game) verifyProduct(html, game);
    }]);
  }
  for (const game of games) {
    checks.push([game.screenshot, async (response) => {
      const image = await readFile(new URL("../" + game.preview, import.meta.url));
      assert.ok(image.equals(Buffer.from(await response.arrayBuffer())), "Screenshot mismatch for " + game.title);
    }]);
    if (stores) checks.push([game.store, async (response) => verifyStore(await response.text(), game)]);
  }
  const results = await Promise.allSettled(checks.map(async ([url, inspect]) => inspect(await readPublic(url))));
  for (const [i, result] of results.entries()) {
    const url = checks[i][0];
    if (result.status === "fulfilled") console.log("OK", url);
    else {
      process.exitCode = 1;
      console.error("FAIL", url, result.reason.cause?.code || result.reason.message);
    }
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await verifyLive(process.argv.includes("--stores"));
