import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
    assert.throws(() => verifyGameSections(page.replaceAll(arrow.page, nova.page)), /Mismatched/);
    assert.throws(() => verifyGameSections(page + "[extra](" + arrow.store + ")"), /Unexpected/);
  }
});

test("published bilingual artwork remains portable", async () => {
  const files = await inventory();
  assert.equal(Object.keys(files).filter((name) => name.startsWith("assets/veryfun-")).length, 10);
});
