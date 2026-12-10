import test from "node:test";
import assert from "node:assert/strict";
import { compareRuns } from "./comparison.js";

test("comparison deltas use the first run as the reference", () => {
  const rows = compareRuns([
    { name: "Base", field: { magnitude: 10 }, potential: 4 },
    { name: "Changed", field: { magnitude: 15 }, potential: -2 },
  ]);

  assert.deepEqual(rows.map(({ deltaField, deltaPotential }) => [deltaField, deltaPotential]), [
    [0, 0], [5, -6],
  ]);
});
