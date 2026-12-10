import { useEffect, useState } from "react";
import { getValidation } from "../api";

export default function ValidationPanel() {
  const [cases, setCases] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getValidation().then(data => setCases(data.cases))
      .catch(() => setError("Validation data is unavailable while the physics service is offline."));
  }, []);

  return (
    <section id="validation" className="card scroll-mt-4">
      <h2>Testing &amp; validation</h2>
      <p className="mb-3 text-xs text-slate-500">
        Four closed-form Coulomb cases plus the independent identity E = −∇V.
        Percentage error is undefined when the reference is zero.
      </p>
      {error && <p role="status" className="text-sm text-amber-300">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-xs">
          <thead className="text-slate-500">
            <tr><th className="py-2">Case / quantity</th><th className="text-right">Calculated</th><th className="text-right">Reference</th><th className="text-right">Error</th></tr>
          </thead>
          <tbody className="text-slate-300">
            {cases ? cases.map(testCase => (
              <tr key={testCase.id} className="border-t border-slate-800/70">
                <td className="py-2">{testCase.id}. {testCase.name}<span className="block text-[10px] text-slate-500">{testCase.charges.map(c => `${c.q > 0 ? "+" : ""}${c.q} nC at (${c.x}, ${c.y}) m`).join("; ")} · P=({testCase.observation.x}, {testCase.observation.y}) m</span></td>
                <td className="text-right font-mono">{testCase.fields.magnitude.calculated.toFixed(4)} N/C</td>
                <td className="text-right font-mono">{testCase.fields.magnitude.reference.toFixed(4)} N/C</td>
                <td className="text-right font-mono text-emerald-400">
                  {testCase.fields.magnitude.error_pct == null ? "undefined (zero reference)" : `${testCase.fields.magnitude.error_pct.toExponential(2)}%`}
                </td>
              </tr>
            )) : !error && <tr><td colSpan={4} className="py-3 text-slate-600">Loading validation cases…</td></tr>}
          </tbody>
        </table>
      </div>
      {cases && <p className="mt-3 text-xs text-slate-500">
        E = −∇V consistency error: {Math.max(...cases.map(c => c.gradient_check_pct)).toExponential(2)}%.
      </p>}
    </section>
  );
}
