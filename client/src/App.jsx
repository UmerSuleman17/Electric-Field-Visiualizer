import { useCallback, useEffect, useState } from "react";
import { getTopic, simulate } from "./api";
import ChargePanel from "./components/ChargePanel";
import FieldPlot from "./components/FieldPlot";
import FieldProfilePlot from "./components/FieldProfilePlot";
import PotentialPlot from "./components/PotentialPlot";
import ResultsPanel from "./components/ResultsPanel";
import HistoryPanel from "./components/HistoryPanel";
import ComparisonPanel from "./components/ComparisonPanel";
import ValidationPanel from "./components/ValidationPanel";

let nextId = 100;
const PRESETS = {
  "Single +": [{ q: 1, x: 0, y: 0 }],
  Dipole: [{ q: 1, x: -0.5, y: 0 }, { q: -1, x: 0.5, y: 0 }],
  "Two +": [{ q: 1, x: -0.5, y: 0 }, { q: 1, x: 0.5, y: 0 }],
  Quadrupole: [
    { q: 1, x: -0.7, y: -0.7 }, { q: -1, x: 0.7, y: -0.7 },
    { q: 1, x: 0.7, y: 0.7 }, { q: -1, x: -0.7, y: 0.7 },
  ],
};

export default function App() {
  const [charges, setCharges] = useState(() => PRESETS.Dipole.map(c => ({ ...c, id: nextId++ })));
  const [obs, setObs] = useState({ x: 0, y: 1 });
  const [bounds] = useState({ x: [-2, 2], y: [-2, 2] });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showLines, setShowLines] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [comparisonRuns, setComparisonRuns] = useState([]);
  const [topicInfo, setTopicInfo] = useState(null);

  const run = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const data = await simulate({
        charges: charges.map(({ q, x, y }) => ({ q, x, y })),
        observation: obs, bounds, nx: 81, ny: 81,
      });
      setResult(data);
    } catch (e) {
      setError(e?.response?.data?.error || e.message || "Simulation failed");
    } finally {
      setBusy(false);
    }
  }, [charges, obs, bounds]);

  useEffect(() => { const timer = setTimeout(run, 220); return () => clearTimeout(timer); }, [run]);
  useEffect(() => { getTopic().then(setTopicInfo).catch(() => {}); }, []);

  const loadPreset = name => setCharges(PRESETS[name].map(c => ({ ...c, id: nextId++ })));
  const reset = () => { loadPreset("Dipole"); setObs({ x: 0, y: 1 }); };
  const loadHistory = item => {
    setCharges(item.charges.map(c => ({ ...c, id: nextId++ })));
    setObs(item.observation);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header id="dashboard" className="border-b border-slate-800 px-6 py-4">
        <div className="mx-auto flex max-w-[1700px] flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Physics Simulation Studio</h1>
            <p className="text-xs text-slate-500">Electric field &amp; potential · Coulomb’s law · SI units</p>
          </div>
          <nav aria-label="Main navigation" className="flex flex-wrap gap-3 text-xs text-slate-400">
            <a href="#workspace" className="hover:text-sky-300">Workspace</a>
            <a href="#comparison" className="hover:text-sky-300">Compare</a>
            <a href="#validation" className="hover:text-sky-300">Validation</a>
            <a href="#history" className="hover:text-sky-300">History</a>
            <a href="#about" className="hover:text-sky-300">About</a>
          </nav>
          <div className="flex items-center gap-2 text-xs" role="status">
            <span className={`h-2 w-2 rounded-full ${busy ? "bg-amber-400" : error ? "bg-red-500" : "bg-emerald-400"}`} />
            <span className="text-slate-400">{busy ? "computing…" : error ? "engine error" : "ready"}</span>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1700px] gap-3 px-4 pt-4 md:grid-cols-3">
        <div className="card md:col-span-2">
          <h2>Explore a physical system</h2>
          <p className="text-sm text-slate-400">Change point-charge values, calculate the field, inspect three scientific plots, and compare conditions against hand-checked reference cases.</p>
        </div>
        <div className="card"><h2>Topic</h2><p className="text-sm text-slate-300">{topicInfo?.topic || "Coulomb’s law and superposition"}</p><p className="mt-1 text-xs text-slate-500">k = {topicInfo?.constants?.k?.toExponential(2) || "8.99×10⁹"} N·m²/C²</p></div>
      </section>

      {error && <div role="alert" className="mx-auto mt-4 max-w-[1700px] rounded-lg border border-red-900 bg-red-950/50 px-4 py-2 text-sm text-red-300">{error} — check that the API and physics engine are running.</div>}

      <main id="workspace" className="mx-auto grid max-w-[1700px] scroll-mt-4 gap-4 px-4 py-4 lg:grid-cols-[300px_minmax(0,1fr)_minmax(0,1fr)]">
        <ChargePanel charges={charges} setCharges={setCharges} obs={obs} setObs={setObs}
          showLines={showLines} setShowLines={setShowLines} showVectors={showVectors}
          setShowVectors={setShowVectors} onPreset={loadPreset} onRun={run} onReset={reset} busy={busy} />
        <section className="card">
          <h2>Electric field — vectors and field lines</h2>
          <FieldPlot result={result} bounds={bounds} obs={obs} showLines={showLines} showVectors={showVectors} />
        </section>
        <section className="flex flex-col gap-4">
          <div className="card"><h2>Electric potential — contour map</h2><PotentialPlot result={result} bounds={bounds} /></div>
          <div className="card"><h2>Electric field profile</h2><FieldProfilePlot result={result} bounds={bounds} obs={obs} /></div>
          <ResultsPanel result={result} obs={obs} />
        </section>
      </main>

      <div className="mx-auto grid max-w-[1700px] scroll-mt-4 gap-4 px-4 pb-10">
        <ComparisonPanel runs={comparisonRuns} setRuns={setComparisonRuns} current={result} charges={charges} obs={obs} />
        <ValidationPanel />
        <section id="about" className="card scroll-mt-4">
          <h2>About the model</h2>
          <p className="text-sm text-slate-400">{topicInfo?.equation || "E = k Σ[qᵢ(r − rᵢ)/|r − rᵢ|³]; V = k Σ[qᵢ/|r − rᵢ|]"}</p>
          <p className="mt-2 text-sm text-slate-400">{topicInfo?.method || "Coulomb’s law with superposition on a two-dimensional sampled grid."} Inputs use nC and m; outputs use N/C and V.</p>
          <ul className="mt-2 list-inside list-disc text-xs text-slate-500">
            {(topicInfo?.assumptions || ["Stationary point charges in vacuum.", "The plot shows a two-dimensional cross-section of a three-dimensional field.", "A 1 mm softening radius keeps results finite at a charge."]).map(item => <li key={item}>{item}</li>)}
          </ul>
        </section>
      </div>

      <HistoryPanel id="history" charges={charges} obs={obs} result={result} onLoad={loadHistory} />
    </div>
  );
}
