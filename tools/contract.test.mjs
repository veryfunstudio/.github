import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { games } from "./studio.mjs";
import { localReferences, inventory, verifyGameSections } from "./check.mjs";
test("asset references cover HTML images and local font files", () => {
  assert.deepEqual(
    localReferences(
      '<img src="image.webp"><style>src:url(\'font.woff2\')</style><img src="https://example.com/remote.png">',
    ),
    ["image.webp", "font.woff2"],
  );
});
test("a bilingual copy-paste error must fail even when both editions agree", async () => {
  const [arrow, nova] = games;
  for (const locale of ["README.md", "README.zh-CN.md"]) {
    const page = await readFile(new URL("../profile/" + locale, import.meta.url), "utf8");
    verifyGameSections(page);
    const crossed = page.replace(arrow.store, "wrong").replace(nova.store, arrow.store).replace("wrong", nova.store);
    assert.throws(() => verifyGameSections(crossed), /Mismatched/);
    assert.throws(() => verifyGameSections(page.replace(arrow.page, nova.page)), /Mismatched/);
    assert.throws(() => verifyGameSections(page.replaceAll(arrow.page, nova.page)), /Mismatched/);
    assert.throws(() => verifyGameSections(page + "[extra](" + arrow.store + ")"), /Unexpected/);
  }
});

test("the artwork directory and the published inventory cover the same files", async () => {
  const files = await inventory();
  const artwork = await readdir(new URL("../assets/", import.meta.url), { recursive: true });
  const paths = artwork.filter((name) => /\.(?:svg|jpe?g|png|webp|gif|avif)$/i.test(name))
    .map((name) => "assets/" + name.replaceAll("\\", "/"));
  assert.deepEqual(paths.sort(), Object.keys(files).filter((name) => name.startsWith("assets/")).sort());
});

test("maintenance links point to the checked-in sources and rules", async () => {
  for (const file of ["README.md", "ASSETS.md", "docs/governance/maintenance.md"]) {
    const doc = new URL("../" + file, import.meta.url);
    for (const [, target] of (await readFile(doc, "utf8")).matchAll(/\]\((?!https?:)([^)]+)\)/g)) {
      const dest = new URL(target, doc);
      assert.ok(dest.href.startsWith(new URL("../", import.meta.url).href));
      assert.ok((await readFile(dest)).length, target);
    }
  }
});

test("the existing review workflow runs the offline checks with pinned, read-only tooling", async () => {
  const workflow = await readFile(new URL("../.github/workflows/checks.yml", import.meta.url), "utf8");
  assert.match(workflow, /^permissions:\n  contents: read$/m);
  assert.doesNotMatch(workflow, /:\s*write\b|(?:^|\s)#/m);
  assert.match(workflow, /node-version-file: \.nvmrc/);
  assert.match(workflow, /- run: npm run check$/m);
  for (const [, action] of workflow.matchAll(/- uses: (.+)/g)) assert.match(action, /@[0-9a-f]{40}$/);
  const tools = new URL("./", import.meta.url);
  for (const file of (await readdir(tools)).filter((name) => name.endsWith(".mjs")))
    assert.doesNotMatch(await readFile(new URL(file, tools), "utf8"), /(?:^|[;}])\s*\/[/*]/m, file);
});
