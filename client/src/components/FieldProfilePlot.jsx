import { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import { buildFieldProfile } from "../utils/profile";

export default function FieldProfilePlot({ result, bounds, obs }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current || !result?.grid) return;
    const row = result.grid.y.reduce((best, y, index) =>
      Math.abs(y - obs.y) < Math.abs(result.grid.y[best] - obs.y) ? index : best, 0);
    const profile = buildFieldProfile(result.grid, row);
    Plotly.react(ref.current, [{
      type: "scatter", mode: "lines", x: profile.map(p => p.x),
      y: profile.map(p => p.magnitude), name: "|E|",
      line: { color: "#38bdf8", width: 2 },
    }], {
      margin: { l: 55, r: 12, t: 8, b: 46 },
      paper_bgcolor: "#0b1120", plot_bgcolor: "#0b1120",
      font: { color: "#94a3b8", size: 11 },
      xaxis: { title: "x (m)", range: bounds.x, gridcolor: "#1e293b" },
      yaxis: { title: "|E| (N/C)", rangemode: "tozero", gridcolor: "#1e293b" },
      showlegend: false,
    }, { displayModeBar: false, responsive: true });
  }, [result, bounds, obs.y]);

  return (
    <div>
      <div ref={ref} className="h-[260px] w-full" />
      <p className="mt-1 text-[11px] text-slate-500">
        Field magnitude along the horizontal slice nearest y = {obs.y.toFixed(2)} m.
      </p>
    </div>
  );
}
