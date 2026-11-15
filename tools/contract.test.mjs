import test from "node:test";
import assert from "node:assert/strict";
import { localReferences, inventory } from "./check.mjs";
test("asset references cover HTML images and local font files", () => {
  assert.deepEqual(
    localReferences(
      '<img src="image.webp"><style>src:url(\'font.woff2\')</style><img src="https://example.com/remote.png">',
    ),
    ["image.webp", "font.woff2"],
  );
});
test("published bilingual artwork remains portable", async () => {
  const files = await inventory();
  assert.equal(Object.keys(files).filter((name) => name.startsWith("assets/veryfun-")).length, 10);
});
