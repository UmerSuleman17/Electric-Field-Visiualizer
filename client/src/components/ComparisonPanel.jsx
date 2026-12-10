import { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import { compareRuns } from "../utils/comparison";

export default function ComparisonPanel({ runs, setRuns, current, charges, obs }) {
  const fieldChart = useRef(null);
  const potentialChart = useRef(null);
  const addCurrent = () => {
    if (!current || runs.length >= 3) return;
    setRuns(items => [...items, {
      name: `Run ${items.length + 1}`,
      charges: charges.map(({ q, x, y }) => ({ q, x, y })),
      observation: { ...obs }, field: { ...current.field }, potential: current.potential,
    }]);
  };
  const rows = compareRuns(runs);

  useEffect(() => {
    if (!rows.length || !fieldChart.current || !potentialChart.current) return;
    const layout = title => ({
      title: { text: title, font: { size: 12 } },
      margin: { l: 55, r: 8, t: 35, b: 40 },
      paper_bgcolor: "#0b1120", plot_bgcolor: "#0b1120",
      font: { color: "#94a3b8", size: 10 },
      xaxis: { gridcolor: "#1e293b" }, yaxis: { gridcolor: "#1e293b" },
    });
    Plotly.react(fieldChart.current, [{ type: "bar", x: rows.map(run => run.name), y: rows.map(run => run.field.magnitude), marker: { color: "#38bdf8" } }], layout("Field magnitude (N/C)"), { displayModeBar: false, responsive: true });
    Plotly.react(potentialChart.current, [{ type: "bar", x: rows.map(run => run.name), y: rows.map(run => run.potential), marker: { color: "#a78bfa" } }], layout("Potential (V)"), { displayModeBar: false, responsive: true });
  }, [runs]);

  return (
    <section id="comparison" className="card scroll-mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2>Parameter comparison</h2><p className="text-xs text-slate-500">Compare up to three runs. Deltas use the first run as the reference.</p></div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={addCurrent} disabled={!current || runs.length >= 3}>Add current run</button>
          <button className="btn-ghost" onClick={() => setRuns([])} disabled={!runs.length}>Clear</button>
        </div>
      </div>
      {!rows.length ? <p className="mt-3 text-sm text-slate-500">Run a simulation, then add it here to compare conditions.</p> : (
        <>
          <div className="grid gap-2 md:grid-cols-2"><div ref={fieldChart} className="h-[260px]" /><div ref={potentialChart} className="h-[260px]" /></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] text-left text-xs">
              <thead className="text-slate-500"><tr><th className="py-2">Run</th><th className="text-right">Charges</th><th className="text-right">P (m)</th><th className="text-right">|E| (N/C)</th><th className="text-right">Δ|E| (N/C)</th><th className="text-right">V (V)</th><th className="text-right">ΔV (V)</th></tr></thead>
              <tbody className="text-slate-300">{rows.map((run, index) => (
                <tr key={`${run.name}-${index}`} className="border-t border-slate-800/70">
                  <td className="py-2">{run.name}{index === 0 && <span className="ml-1 text-slate-500">(reference)</span>}</td>
                  <td className="text-right">{run.charges.length}</td>
                  <td className="text-right font-mono">({run.observation.x}, {run.observation.y})</td>
                  <td className="text-right font-mono">{run.field.magnitude.toExponential(3)}</td>
                  <td className="text-right font-mono">{run.deltaField.toExponential(3)}</td>
                  <td className="text-right font-mono">{run.potential.toExponential(3)}</td>
                  <td className="text-right font-mono">{run.deltaPotential.toExponential(3)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}
      {runs.length > 1 && <p className="mt-2 text-xs text-slate-500">A positive Δ|E| means the changed conditions increased field magnitude at that run’s observation point.</p>}
    </section>
  );
}
