import { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";

export default function PotentialPlot({ result, bounds }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current || !result?.grid) return;
    const { x: xs, y: ys, potential } = result.grid;

    // robust colour range — ignore the singular spikes near charges
    const abs = potential.flat().filter(Number.isFinite).map(Math.abs).sort((a, b) => a - b);
    const vmax = abs.length ? abs[Math.floor(abs.length * 0.97)] || 1 : 1;
    const z = potential.map(row => row.map(v => Math.max(-vmax, Math.min(vmax, v))));

    const traces = [
      {
        type: "contour", x: xs, y: ys, z,
        colorscale: "RdBu", reversescale: true, zmin: -vmax, zmax: vmax,
        contours: { coloring: "heatmap", showlabels: true, labelfont: { size: 9, color: "#e2e8f0" } },
        colorbar: { title: { text: "V (volts)", side: "right" }, thickness: 11, len: 0.9 },
        hovertemplate: "x=%{x:.2f} m<br>y=%{y:.2f} m<br>V=%{z:.3f} V<extra></extra>",
      },
      {
        type: "scatter", mode: "markers+text",
        x: result.charges.map(c => c.x),
        y: result.charges.map(c => c.y),
        text: result.charges.map(c => `${c.q > 0 ? "+" : ""}${c.q} nC`),
        textposition: "top center",
        textfont: { size: 10, color: "#e2e8f0" },
        marker: {
          size: 11,
          color: result.charges.map(c => (c.q >= 0 ? "#ef4444" : "#3b82f6")),
          line: { color: "#f8fafc", width: 1.5 },
        },
        hoverinfo: "text",
      },
    ];

    Plotly.react(ref.current, traces, {
      margin: { l: 48, r: 8, t: 8, b: 42 },
      paper_bgcolor: "#0b1120", plot_bgcolor: "#0b1120",
      font: { color: "#94a3b8", size: 11 },
      xaxis: { title: "x (m)", range: bounds.x, gridcolor: "#1e293b", zerolinecolor: "#334155" },
      yaxis: { title: "y (m)", range: bounds.y, scaleanchor: "x",
               gridcolor: "#1e293b", zerolinecolor: "#334155" },
      showlegend: false,
    }, { displayModeBar: false, responsive: true });
  }, [result, bounds]);

  return (
    <div>
      <div ref={ref} className="h-[360px] w-full" />
      <button className="btn-ghost mt-2" disabled={!result} onClick={() => Plotly.downloadImage(ref.current, {
        format: "png", filename: "electric-potential", width: 1200, height: 900, scale: 2,
      })}>Download potential graph (PNG)</button>
      <p className="mt-1 text-[11px] text-slate-500">
        Red = positive potential, blue = negative · contour lines are equipotentials (V).
        Colour range clipped at the 97th percentile to suppress the 1/r singularity.
      </p>
    </div>
  );
}
