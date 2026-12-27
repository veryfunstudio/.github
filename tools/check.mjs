import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { games } from "./studio.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const sha = (data) => createHash("sha256").update(data).digest("hex");
export function localReferences(text) {
  return [...text.matchAll(/(?:src|srcset)="([^"]+)"|url\(['"]?([^)'"\s]+)['"]?\)/g)]
    .map((match) => match[1] || match[2])
    .filter((value) => !/^(?:https?:|data:)/.test(value));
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
    const stores = storeLinks(body);
    if (stores.length !== 1 || stores[0] !== game.store || !links(body).includes(game.page))
      throw Error(`Mismatched product or store for ${game.title}`);
  }
}

export async function inventory() {
  const english = await fs.readFile(path.join(root, "profile/README.md"), "utf8");
  const chinese = await fs.readFile(path.join(root, "profile/README.zh-CN.md"), "utf8");
  for (const profile of [english, chinese]) verifyGameSections(profile);
  const assetsFor = (text) => localReferences(text).sort();
  if (JSON.stringify(assetsFor(english)) !== JSON.stringify(assetsFor(chinese)))
    throw new Error("Bilingual profiles must use the same artwork");
  const destinations = (text) =>
    [...text.matchAll(/(?:href="|\]\()((?:https:|mailto:)[^"\s)]+)/g)].map((match) => match[1]).sort();
  if (JSON.stringify(destinations(english)) !== JSON.stringify(destinations(chinese)))
    throw new Error("Bilingual profile destinations have drifted");
  for (const text of [english, chinese])
    for (const match of text.matchAll(/<img\b([^>]+)>/g))
      if (!/alt="[^"]+"/.test(match[1])) throw new Error("Profile image needs descriptive alt text");
  const paths = new Set(["profile/README.md", "profile/README.zh-CN.md"]);
  for (const [text, base] of [
    [english, "profile"],
    [chinese, "profile"],
  ])
    for (const name of localReferences(text)) {
      const target = path.resolve(root, base, name);
      if (!target.startsWith(root + path.sep)) throw new Error(`External local asset: ${name}`);
      paths.add(path.relative(root, target));
    }
  if (assetsFor(english).length !== 10)
    throw new Error("Expected ten responsive assets in the current profile");
  const result = {};
  for (const name of [...paths].sort()) {
    const file = path.join(root, name),
      data = await fs.readFile(file);
    if ((await fs.lstat(file)).isSymbolicLink()) throw new Error(`Linked asset is not portable: ${name}`);
    if (!data.length) throw new Error(`Empty asset: ${name}`);
    if (
      name.endsWith(".webp") &&
      (data.toString("ascii", 0, 4) !== "RIFF" || data.toString("ascii", 8, 12) !== "WEBP")
    )
      throw new Error(`Invalid WebP: ${name}`);
    result[name] = sha(data);
  }
  return result;
}
export async function check() {
  const actual = await inventory();
  const saved = JSON.parse(await fs.readFile(path.join(root, "assets-manifest.json"), "utf8"));
  if (JSON.stringify(actual) !== JSON.stringify(saved))
    throw new Error(
      "Artwork/source inventory changed. Review the files, then run node tools/check.mjs --write-manifest.",
    );
  console.log(
    `PASS: ${Object.keys(actual).length} source/artwork files, bilingual profile links, current artwork`,
  );
}
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  if (process.argv.includes("--write-manifest"))
    await fs.writeFile(
      path.join(root, "assets-manifest.json"),
      JSON.stringify(await inventory(), null, 2) + "\n",
    );
  else await check();
}
