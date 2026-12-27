import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { inventory, sha, verifyPictures } from "./check.mjs";
import { profile } from "./profile.mjs";
import { readPublic } from "./verify-site.mjs";

const org = "veryfunstudio";
const repo = `/${org}/.github`;
const pages = {
  en: `https://github.com/${org}`,
  zh: `https://github.com${repo}/blob/main/profile/README.zh-CN.md`,
};

function answers(markup) {
  return [...markup.matchAll(/<details>\s*<summary>([^<]+)<\/summary>([\s\S]*?)<\/details>/g)]
    .map(([, label, body]) => [label, body.replace(/<[^>]*>/g, "").trim()]);
}

export function verifyPublished(html, locale) {
  const source = profile(locale);
  const article = html.match(/<article\b[^>]*markdown-body[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(article, "Missing public profile at " + pages[locale]);
  verifyPictures(article.replaceAll(`"${repo}/raw/main/assets/`, '"../assets/'));
  assert.deepEqual(answers(article), answers(source), "Public move feedback changed");
  const expected = [...source.matchAll(/(?:href="|\]\()([^"\s)]+)/g)].map(([, url]) =>
    url.startsWith("README.") ? `${repo}/blob/main/profile/${url}` : url);
  const actual = [...article.matchAll(/<a\b([^>]*?)href="([^"]+)"/g)]
    .filter(([, attributes]) => !attributes.includes('class="anchor"')).map(([, , url]) => url);
  assert.deepEqual(actual, expected, "Public destinations differ from the profile");
  for (const url of expected.filter((link) => link.startsWith("#")))
    assert.ok(article.includes(`id="user-content-${url.slice(1)}"`), "Broken shortcut " + url);
}

async function verifyLive() {
  const manifest = await inventory();
  for (const [locale, url] of Object.entries(pages)) {
    verifyPublished(await (await readPublic(url)).text(), locale);
    console.log("OK", url);
  }
  await Promise.all(Object.entries(manifest).map(async ([path, digest]) => {
    const url = `https://raw.githubusercontent.com${repo}/main/${path}`;
    const data = Buffer.from(await (await readPublic(url)).arrayBuffer());
    assert.equal(sha(data), digest, "Public file out of date: " + path);
    console.log("OK", path);
  }));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await verifyLive();
