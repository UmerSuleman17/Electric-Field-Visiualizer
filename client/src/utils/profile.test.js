import test from "node:test";
import assert from "node:assert/strict";
import { buildFieldProfile } from "./profile.js";

test("field profile uses one horizontal grid slice with SI coordinates", () => {
  assert.deepEqual(buildFieldProfile({
    x: [-1, 0, 1], y: [-1, 1], magnitude: [[1, 2, 3], [4, 5, 6]],
  }, 1), [
    { x: -1, magnitude: 4 }, { x: 0, magnitude: 5 }, { x: 1, magnitude: 6 },
  ]);
});
