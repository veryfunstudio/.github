import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { games, site, studio } from "./studio.mjs";
import { covers } from "./cover.mjs";
import { publication } from "./profile.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const sha = (data) => createHash("sha256").update(data).digest("hex");
export function localReferences(text) {
  return [...text.matchAll(/(?:src|srcset)="([^"]+)"|url\(['"]?([^)'"\s]+)['"]?\)/g)]
    .map((match) => match[1] || match[2])
    .filter((value) => !/^(?:https?:|data:)/.test(value));
}
export function verifyPictures(html) {
  const links = [...html.matchAll(/<p\b[^>]*>\s*<a href="([^"]+)"[^>]*>\s*(?:<themed-picture\b[^>]*>)?<picture>([\s\S]*?)<\/picture>(?:<\/themed-picture>)?\s*<\/a>\s*<\/p>/g)];
  const destinations = [site, ...games.map((game) => game.page)];
  if (links.length !== destinations.length || html.match(/<img\b/g)?.length !== links.length)
    throw Error("Each responsive picture needs one linked HTML block");
  for (const [i, [, href, picture]] of links.entries()) {
    if (href !== destinations[i]) throw Error("Unexpected image destination: " + href);
    if (!/<img\b[^>]* alt="[^"]+"/.test(picture)) throw Error("Missing image or alt text for " + href);
    const actual = localReferences(picture);
    const game = games[i - 1];
    const expected = game ? [game.preview, game.feature] : covers.map(({ path }) => path);
    if (actual.length !== expected.length || !expected.every((path) => actual.includes("../" + path)))
      throw Error("Wrong responsive artwork for " + href);
  }
}

export function verifyGameSections(text) {
  const sections = text.split(/^### /m).slice(1);
  if (sections.length !== games.length) throw Error("Unexpected number of featured games");
  const links = (body) => [...body.matchAll(/(?:href="|\]\()([^"\s)]+)/g)].map((match) => match[1]);
  const storeLinks = (body) => links(body).filter((url) => url.includes("play.google.com"));
  if (storeLinks(text).length !== games.length) throw Error("Unexpected Play link outside the catalog");
  for (const game of games) {
    const body = sections.find((section) => section.startsWith(game.title + "\n"));
    if (!body) throw Error(`Missing section for ${game.title}`);
    if (!body.includes(" " + game.developer + "\n")) throw Error("Unexpected Play developer for " + game.title);
    const stores = storeLinks(body);
    const products = links(body).filter((href) => href.startsWith(studio.games) && href !== studio.games);
    if (stores.length !== 1 || stores[0] !== game.store ||
        products.length !== 2 || products.some((url) => url !== game.page))
      throw Error(`Mismatched product or store for ${game.title}`);
  }
}

async function regular(file) {
  const info = await fs.lstat(file);
  if (!info.isFile() || await fs.realpath(file) !== file) throw Error(`Non-portable file: ${file}`);
  return fs.readFile(file);
}

const manifest = "assets-manifest.json";

async function prepare(base, name) {
  const parts = name.split("/");
  if (parts.some((s) => !s || s === "." || s === ".." || /[:\\]/.test(s))) throw Error("Invalid path: " + name);
  let folder = base;
  for (const dir of parts.slice(0, -1)) {
    folder = path.join(folder, dir);
    await fs.mkdir(folder).catch((error) => {
      if (error.code !== "EEXIST") throw error;
    });
    if (!(await fs.lstat(folder)).isDirectory()) throw Error("Linked output folder: " + folder);
  }
  const info = await fs.lstat(path.join(base, name)).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (info && (!info.isFile() || info.nlink !== 1)) throw Error("Linked output: " + name);
}

export async function render(base = root) {
  const planned = publication();
  for (const name of [manifest, ...planned.keys()]) await prepare(base, name);
  for (const [name, contents] of planned) await fs.writeFile(path.join(base, name), contents);
}

export async function inventory() {
  const generated = publication();
  const english = (await regular(path.join(root, "profile/README.md"))).toString();
  const chinese = (await regular(path.join(root, "profile/README.zh-CN.md"))).toString();
  for (const profile of [english, chinese]) {
    verifyPictures(profile);
    verifyGameSections(profile);
  }
  const assetsFor = (text) => localReferences(text).sort();
  if (JSON.stringify(assetsFor(english)) !== JSON.stringify(assetsFor(chinese)))
    throw new Error("Bilingual profiles must use the same artwork");
  const destinations = (text) =>
    [...text.matchAll(/(?:href="|\]\()((?:https:|mailto:)[^"\s)]+)/g)].map((match) => match[1]).sort();
  if (JSON.stringify(destinations(english)) !== JSON.stringify(destinations(chinese)))
    throw new Error("Bilingual profile destinations have drifted");
  const paths = new Set(["profile/README.md", "profile/README.zh-CN.md"]);
  for (const [text, base] of [
    [english, "profile"],
    [chinese, "profile"],
  ])
    for (const name of localReferences(text)) {
      const target = path.resolve(root, base, name);
      if (!target.startsWith(root + path.sep)) throw new Error(`External local asset: ${name}`);
      paths.add(path.relative(root, target).split(path.sep).join("/"));
    }
  for (const name of generated.keys())
    if (!paths.has(name)) throw Error("Generated file is unreachable: " + name);
  const result = {};
  for (const name of [...paths].sort()) {
    const file = path.join(root, name),
      data = await regular(file);
    if (generated.has(name) && !data.equals(Buffer.from(generated.get(name))))
      throw Error("Output has drifted from its source: " + name);
    if (!data.length) throw new Error(`Empty asset: ${name}`);
    if (name.endsWith(".jpg") && (data.length < 4 || data.readUInt16BE(0) !== 0xffd8 || data.readUInt16BE(data.length - 2) !== 0xffd9))
      throw new Error(`Invalid JPEG: ${name}`);
    if (name.endsWith(".svg") && !/^<svg\b[\s\S]*<\/svg>\s*$/.test(data.toString()))
      throw new Error(`Invalid SVG: ${name}`);
    result[name] = sha(data);
  }
  return result;
}
export async function check() {
  const actual = await inventory();
  const saved = JSON.parse((await regular(path.join(root, manifest))).toString());
  if (JSON.stringify(actual) !== JSON.stringify(saved))
    throw new Error(
      "Artwork/source inventory changed. Review the sources, then run npm run render.",
    );
  console.log(
    `PASS: ${Object.keys(actual).length} source/artwork files, bilingual profile links, current artwork`,
  );
}
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  if (process.argv.includes("--render")) await render();
  if (process.argv.includes("--write-manifest")) {
    await prepare(root, manifest);
    await fs.writeFile(path.join(root, manifest), JSON.stringify(await inventory(), null, 2) + "\n");
  } else await check();
}
