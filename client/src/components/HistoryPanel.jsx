import { useEffect, useState } from "react";
import { getHistory, saveHistory, deleteHistory } from "../api";

export default function HistoryPanel({ id = "history", charges, obs, result, onLoad }) {
  const [items, setItems]   = useState([]);
  const [label, setLabel]   = useState("");
  const [status, setStatus] = useState("");

  const refresh = () =>
    getHistory()
      .then((data) => setItems(Array.isArray(data) ? data : (data?.items ?? [])))
      .catch(() => setStatus("history unavailable (MongoDB offline)"));

  useEffect(() => { refresh(); }, []);

  const save = async () => {
    if (!result) return;
    try {
      await saveHistory({
        label: label || `Simulation ${new Date().toLocaleString()}`,
        charges: charges.map(({ q, x, y }) => ({ q, x, y })),
        observation: obs,
        result: { field: result.field, potential: result.potential },
      });
      setLabel(""); setStatus("saved ✓"); refresh();
    } catch { setStatus("could not save — MongoDB offline"); }
  };

  const remove = async (id) => { await deleteHistory(id).catch(() => {}); refresh(); };

  return (
    <section id={id} className="mx-auto max-w-[1700px] scroll-mt-4 px-4 pb-10">
      <div className="card">
        <h2>Simulation history</h2>
        <div className="mb-3 flex flex-wrap gap-2">
          <input value={label} onChange={e => setLabel(e.target.value)}
                 placeholder="Label this configuration…" className="field max-w-xs" />
          <button onClick={save} disabled={!result} className="btn">Save</button>
          {status && <span className="self-center text-xs text-slate-500">{status}</span>}
        </div>
        {items.length === 0 ? (
          <p className="text-sm text-slate-600">No saved simulations yet.</p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {items.map(it => (
              <li key={it._id}
                  className="rounded-lg border border-slate-800 bg-slate-950/60 p-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="truncate font-medium text-slate-300">{it.label}</span>
                  <button onClick={() => remove(it._id)}
                          className="text-slate-600 hover:text-red-400">✕</button>
                </div>
                <div className="mt-1 text-slate-500">
                  {it.charges.length} charge(s) · P({it.observation.x}, {it.observation.y}) m
                </div>
                <div className="font-mono text-slate-400">
                  |E| = {it.result.field.magnitude.toExponential(3)} N/C ·{" "}
                  V = {it.result.potential.toExponential(3)} V
                </div>
                <button onClick={() => onLoad(it)} className="btn-ghost mt-2 w-full">Reopen this configuration</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
