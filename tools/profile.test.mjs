import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { verifyGameSections, verifyPictures } from "./check.mjs";
import { covers, cover } from "./cover.mjs";
import { profile, publication } from "./profile.mjs";
import { boards, games, site, studio, source, tiles } from "./studio.mjs";

test("every cover shows the same arrows at the playable coordinates, with the same three markers", () => {
  const turns = { U: 0, D: 180, L: -90, R: 90 };
  assert.deepEqual(publication(), publication());
  assert.equal(new Set(covers.map(({ path }) => path)).size, 4);
  for (const spec of covers) {
    const svg = cover(spec);
    assert.doesNotMatch(svg, /[ \t]+$/m);
    const cells = [...svg.matchAll(/id="tile-(\d+)" transform="translate\((-?\d+) (-?\d+)\)"[^>]*>[\s\S]*?rotate\((-?\d+)\)/g)];
    assert.deepEqual(cells.map((m) => m.slice(1).map(Number)),
      tiles().map(({ id, x, y, direction }) => [id, (x - 2) * 92, (y - 2) * 92, turns[direction]]));
    const markers = [...svg.matchAll(/id="choice-(\d+)-(\d+)"[\s\S]*?>(\d+)<\/text>/g)];
    assert.deepEqual(markers.map((m) => m.slice(1).map(Number)), [[1, 2, 1], [2, 10, 2], [3, 14, 3]]);
    assert.doesNotMatch(svg, /<(?:script|image|foreignObject|animate)|\bon\w+=|href=|@import|url\((?!#)/i);
    const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
    assert.equal(ids.length, new Set(ids).size);
    for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref));
  }
});

test("the cover uses the correct source across screen size, theme and fallback", () => {
  for (const locale of ["en", "zh"]) {
    const page = profile(locale);
    const picture = page.match(/<picture>([\s\S]*?)<\/picture>/)[1];
    const sources = [...picture.matchAll(/<source media="([^"]+)" srcset="[^"]*\/([^/"]+)"/g)];
    assert.deepEqual(sources.map((m) => m.slice(1)), [
      ["(max-width: 600px) and (prefers-color-scheme: dark)", "studio-dark-mobile.svg"],
      ["(max-width: 600px)", "studio-light-mobile.svg"],
      ["(prefers-color-scheme: dark)", "studio-dark-desktop.svg"],
    ]);
    assert.match(picture, /<img src="[^"]*\/studio-light-desktop\.svg"[^>]*alt="[^"]*Arrow Out/);
    for (const { feature, preview } of games) {
      const start = page.indexOf(`<source media="(max-width: 600px)" srcset="../${preview}"`);
      assert.ok(start > 0 && page.indexOf(`<img src="../${feature}"`) > start);
    }
  }
});

test("GitHub must preserve the linked picture as a single block, including after wrapping it", () => {
  const doc = profile("en");
  const rendered = doc.replaceAll("<picture>", '<themed-picture data-catalyst-inline="true"><picture>')
    .replaceAll("</picture>", "</picture></themed-picture>");
  verifyPictures(rendered);
  for (const broken of [
    doc.replace("<p><a ", "<a "),
    rendered.replace("<picture>", "<picture></picture></themed-picture></a></p>"),
    doc.replace('alt="VeryFun Studio', 'title="VeryFun Studio'),
    doc.replace(`href="${site}"`, `href="${games[0].page}"`),
    doc.replace(games[0].preview, games[1].preview),
    doc.replace(games[2].feature, games[1].feature),
  ]) assert.throws(() => verifyPictures(broken));
});

test("both languages offer three moves, the same answer, and direct text links without artwork", () => {
  for (const [lang, alternate, responses] of [
    ["en", "README.zh-CN.md", [/yellow/, /Yes!.*purple.*middle/, /green/]],
    ["zh", "README.md", [/黄色/, /答对了.*紫色.*中间/, /绿色/]],
  ]) {
    const doc = profile(lang);
    const [puzzle, catalog] = doc.split("## VeryFun Studio\n");
    assert.doesNotMatch(puzzle, /<details\s+open/);
    const choices = [...puzzle.matchAll(/<details>\s*<summary>(.+)<\/summary>\s*([^\n]+)\s*<\/details>/g)];
    assert.deepEqual(choices.map(([, line]) => line[0] + line.at(-1)), ["①↓", "②↓", "③←"]);
    choices.forEach(([, , response], i) => assert.match(response, responses[i]));
    assert.ok(puzzle.includes(`](${alternate})`));
    assert.equal(puzzle.split(`](${site})`).length - 1, 2);
    assert.ok(puzzle.includes(String(boards)));
    for (const href of [...Object.values(studio), source, ...games.flatMap(({ page, store }) => [page, store])])
      assert.ok(catalog.includes(`](${href})`), href);
    const anchors = [...catalog.matchAll(/\]\(#([^)]+)\)/g)].map((m) => m[1]);
    const headings = [...catalog.matchAll(/^### (.+)$/gm)].map((m) => m[1].toLowerCase().replaceAll(" ", "-"));
    assert.deepEqual(anchors, headings);
    assert.throws(() => verifyGameSections(doc.replace(games[1].developer, games[0].developer)), /developer/);
  }
});

test("each desktop product composition embeds exactly its own unmodified mobile preview", async () => {
  for (const { feature, preview } of games) {
    const svg = await readFile(new URL("../" + feature, import.meta.url), "utf8");
    const jpg = await readFile(new URL("../" + preview, import.meta.url));
    const images = [...svg.matchAll(/<image\b[^>]*href="data:image\/jpeg;base64,([^"]+)"/g)];
    assert.equal(images.length, 1);
    assert.ok(Buffer.from(images[0][1], "base64").equals(jpg), feature);
  }
});
