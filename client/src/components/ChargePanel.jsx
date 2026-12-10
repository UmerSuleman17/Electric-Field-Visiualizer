const PRESET_NAMES = ["Single +", "Dipole", "Two +", "Quadrupole"];

export default function ChargePanel({
  charges, setCharges, obs, setObs,
  showLines, setShowLines, showVectors, setShowVectors,
  onPreset, onRun, onReset, busy,
}) {
  const update = (id, key, value) =>
    setCharges(cs => cs.map(c => (c.id === id ? { ...c, [key]: Number(value) } : c)));

  const add = () =>
    setCharges(cs => [...cs, { id: Date.now(), q: 1, x: 0, y: 0 }]);

  const remove = (id) =>
    setCharges(cs => (cs.length > 1 ? cs.filter(c => c.id !== id) : cs));

  return (
    <aside className="flex flex-col gap-4">
      <div className="card">
        <h2>Point charges</h2>
        <div className="space-y-2">
          {charges.map((c, i) => (
            <div key={c.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-2">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">
                  q{i + 1}
                  <span className={c.q >= 0 ? "text-red-400" : "text-sky-400"}>
                    {" "}({c.q >= 0 ? "+" : "−"})
                  </span>
                </span>
                <button onClick={() => remove(c.id)}
                        className="text-xs text-slate-600 hover:text-red-400">✕</button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {["q", "x", "y"].map(k => (
                  <label key={k} className="block">
                    <span className="text-[10px] uppercase text-slate-600">
                      {k === "q" ? "q (nC)" : `${k} (m)`}
                    </span>
                    <input type="number" step="0.1" value={c[k]}
                           onChange={e => update(c.id, k, e.target.value)}
                           className="field" />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        <button onClick={add} disabled={charges.length >= 20} className="btn-ghost mt-2 w-full">+ Add charge</button>
        <p className="mt-1 text-[10px] text-slate-600">Maximum 20 point charges.</p>
      </div>

      <div className="card">
        <h2>Observation point</h2>
        <div className="grid grid-cols-2 gap-2">
          {["x", "y"].map(k => (
            <label key={k}>
              <span className="text-[10px] uppercase text-slate-600">{k} (m)</span>
              <input type="number" step="0.1" value={obs[k]}
                     onChange={e => setObs(o => ({ ...o, [k]: Number(e.target.value) }))}
                     className="field" />
            </label>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Presets &amp; display</h2>
        <div className="grid grid-cols-2 gap-1">
          {PRESET_NAMES.map(n => (
            <button key={n} onClick={() => onPreset(n)} className="btn-ghost text-xs">
              {n}
            </button>
          ))}
        </div>
        <div className="mt-3 space-y-1 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={showVectors}
                   onChange={e => setShowVectors(e.target.checked)} />
            <span className="text-slate-400">Field vectors</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={showLines}
                   onChange={e => setShowLines(e.target.checked)} />
            <span className="text-slate-400">Field lines</span>
          </label>
        </div>
        <button onClick={onRun} disabled={busy} className="btn mt-3 w-full">
          {busy ? "Computing…" : "Run simulation"}
        </button>
        <button onClick={onReset} className="btn-ghost mt-2 w-full">Reset demonstration values</button>
      </div>
    </aside>
  );
}
