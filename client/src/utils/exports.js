const GRID_HEADERS = ["x (m)", "y (m)", "Ex (N/C)", "Ey (N/C)", "|E| (N/C)", "V (V)"];

export function buildGridCsv(grid) {
  const { x, y, ex, ey, magnitude, potential } = grid;
  return [
    GRID_HEADERS.join(","),
    ...y.flatMap((yValue, row) => x.map((xValue, column) => [
      xValue, yValue, ex[row][column], ey[row][column],
      magnitude[row][column], potential[row][column],
    ].join(","))),
  ].join("\r\n");
}

export function downloadFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
