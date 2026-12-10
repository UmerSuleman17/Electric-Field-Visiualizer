import test from "node:test";
import assert from "node:assert/strict";
import { buildGridCsv } from "./exports.js";

test("grid CSV includes labeled SI columns and each sampled point", () => {
  const csv = buildGridCsv({
    x: [0, 1], y: [0], ex: [[2, 3]], ey: [[4, 5]],
    magnitude: [[Math.sqrt(20), Math.sqrt(34)]], potential: [[6, 7]],
  });

  assert.equal(csv.split("\r\n")[0], "x (m),y (m),Ex (N/C),Ey (N/C),|E| (N/C),V (V)");
  assert.match(csv, /0,0,2,4,4\.47213595499958,6/);
  assert.match(csv, /1,0,3,5,5\.830951894845301,7/);
});
