import { buildGridCsv, downloadFile } from "../utils/exports";

const Row = ({ label, value, unit }) => (
  <div className="flex items-baseline justify-between border-b border-slate-800/70 py-1.5 last:border-0">
    <span className="text-xs text-slate-400">{label}</span>
    <span className="font-mono text-sm text-slate-100">
      {value}<span className="ml-1 text-[10px] text-slate-500">{unit}</span>
    </span>
  </div>
);

export default function ResultsPanel({ result, obs }) {
  return (
    <div className="card">
      <h2>Calculated quantities at observation point</h2>
      <p className="mb-2 font-mono text-[11px] text-slate-500">
        P = ({obs.x.toFixed(2)}, {obs.y.toFixed(2)}) m
      </p>

      {result ? (
        <>
          <Row label="Eₓ"   value={result.field.ex.toExponential(4)}        unit="N/C" />
          <Row label="Eᵧ"   value={result.field.ey.toExponential(4)}        unit="N/C" />
          <Row label="|E|"  value={result.field.magnitude.toExponential(4)} unit="N/C" />
          <Row label="θ"    value={result.field.angle.toFixed(2)}           unit="°"   />
          <Row label="V"    value={result.potential.toExponential(4)}       unit="V"   />
          <button
            className="btn-ghost mt-3 w-full"
            onClick={() => downloadFile("electric-field-grid.csv", buildGridCsv(result.grid), "text/csv")}
          >Download data as CSV</button>
          <button
            className="btn-ghost mt-2 w-full"
            onClick={() => downloadFile("simulation-summary.json", JSON.stringify({ observation: obs, charges: result.charges, field: result.field, potential: result.potential, constants: result.constants }, null, 2), "application/json")}
          >Download simulation summary</button>
        </>
      ) : (
        <p className="text-sm text-slate-500">Run a simulation to see results.</p>
      )}

    </div>
  );
}
