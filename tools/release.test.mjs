import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile, symlink, link, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { render } from "./check.mjs";
import { profile, publication } from "./profile.mjs";
import { games, site } from "./studio.mjs";
import { verifyPublished } from "./verify-published.mjs";

async function workspace(t) {
  const base = await mkdtemp(path.join(tmpdir(), "studio-profile-"));
  t.after(() => rm(base, { recursive: true, force: true }));
  return base;
}

test("a fresh output directory can be rebuilt byte for byte without a prior publication", async (t) => {
  const base = await workspace(t);
  await render(base);
  await writeFile(path.join(base, "profile/README.md"), "local drift");
  await render(base);
  for (const [name] of publication())
    assert.ok((await readFile(path.join(base, name))).equals(await readFile(new URL("../" + name, import.meta.url))), name);
});

test("a linked parent, manifest or output aborts before any content is overwritten", async (t) => {
  const base = await workspace(t);
  const outside = await workspace(t);
  const first = path.join(base, "profile/README.md");
  await mkdir(path.dirname(first));
  await writeFile(first, "untouched");
  await symlink(outside, path.join(base, "assets"), "dir");
  await assert.rejects(render(base), /Linked output folder/);
  assert.deepEqual(await readdir(outside), []);
  await rm(path.join(base, "assets"));
  const manifest = path.join(base, "assets-manifest.json");
  await symlink(first, manifest);
  await assert.rejects(render(base), /Linked output/);
  await rm(manifest);
  const target = path.join(outside, "external");
  await writeFile(target, "preserve");
  await link(target, path.join(base, "profile/README.zh-CN.md"));
  await assert.rejects(render(base), /Linked output/);
  assert.equal(await readFile(first, "utf8"), "untouched");
  assert.equal(await readFile(target, "utf8"), "preserve");
});

function article(lang) {
  const content = profile(lang)
    .replaceAll("../assets/", "/veryfunstudio/.github/raw/main/assets/")
    .replaceAll(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace('href="README.', 'href="/veryfunstudio/.github/blob/main/profile/README.')
    .replaceAll(/^### (.+)$/gm, (_, title) => {
      const slug = title.toLowerCase().replaceAll(" ", "-");
      return `<h3>${title}</h3><a id="user-content-${slug}" class="anchor" href="#${slug}"></a>`;
    });
  return `<article class="markdown-body">${content}</article>`;
}

test("rejects stale, incomplete or misdirected public profiles even on an HTTP success", () => {
  for (const lang of ["en", "zh"]) {
    const html = article(lang);
    verifyPublished(html, lang);
    for (const stale of [
      "<html>Sign in</html>",
      html.replace("/raw/main/", "/raw/old/"),
      html.replace("<details>", "<details open>"),
      html.replace("</summary>", "</summary>Outdated answer"),
      html.replace("①", "③"),
      html.replace('id="user-content-arrow-out"', 'id="stale"'),
      html.replace("/blob/main/profile/", "/blob/main/"),
      html.replace(site, games[0].page),
      html.replace(games[0].store, games[1].store),
      article(lang === "en" ? "zh" : "en"),
    ]) assert.throws(() => verifyPublished(stale, lang));
  }
});
