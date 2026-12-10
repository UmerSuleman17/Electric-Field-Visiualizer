export function buildFieldProfile(grid, row) {
  return grid.x.map((x, column) => ({ x, magnitude: grid.magnitude[row][column] }));
}
