import { useEffect, useRef } from "react";

const W = 620, H = 620;

function arrow(ctx, x1, y1, x2, y2, head = 5) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - 0.4), y2 - head * Math.sin(a - 0.4));
  ctx.lineTo(x2 - head * Math.cos(a + 0.4), y2 - head * Math.sin(a + 0.4));
  ctx.closePath();
  ctx.fill();
}

export default function FieldPlot({ result, bounds, obs, showLines, showVectors }) {
  const ref = useRef(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !result) return;

    const dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = "100%"; cv.style.maxWidth = W + "px"; cv.style.height = "auto";
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const [x0, x1] = bounds.x, [y0, y1] = bounds.y;
    const sx = x => ((x - x0) / (x1 - x0)) * W;
    const sy = y => H - ((y - y0) / (y1 - y0)) * H;

    // background
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, 0, W, H);

    // grid
    ctx.strokeStyle = "#16223a";
    ctx.lineWidth = 1;
    for (let g = Math.ceil(x0); g <= x1; g++) {
      ctx.beginPath(); ctx.moveTo(sx(g), 0); ctx.lineTo(sx(g), H); ctx.stroke();
    }
    for (let g = Math.ceil(y0); g <= y1; g++) {
      ctx.beginPath(); ctx.moveTo(0, sy(g)); ctx.lineTo(W, sy(g)); ctx.stroke();
    }

    // axes
    ctx.strokeStyle = "#334155";
    ctx.beginPath(); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, sy(0)); ctx.lineTo(W, sy(0)); ctx.stroke();

    // tick labels
    ctx.fillStyle = "#475569";
    ctx.font = "10px ui-sans-serif, sans-serif";
    ctx.textAlign = "center";
    for (let g = Math.ceil(x0); g <= x1; g++) ctx.fillText(g, sx(g), sy(0) + 13);
    ctx.textAlign = "right";
    for (let g = Math.ceil(y0); g <= y1; g++) ctx.fillText(g, sx(0) - 5, sy(g) + 3);

    // field lines
    if (showLines && result.fieldLines) {
      ctx.strokeStyle = "rgba(56,189,248,0.55)";
      ctx.lineWidth = 1.1;
      for (const line of result.fieldLines) {
        ctx.beginPath();
        line.forEach(([x, y], i) =>
          i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)));
        ctx.stroke();
      }
    }

    // field vectors
    if (showVectors && result.grid) {
      const { x: xs, y: ys, ex, ey, magnitude } = result.grid;
      const stride = Math.max(1, Math.round(xs.length / 22));
      let maxM = 0;
      for (const row of magnitude) for (const v of row) if (v > maxM) maxM = v;
      if (!maxM) maxM = 1;

      ctx.strokeStyle = "rgba(226,232,240,0.42)";
      ctx.fillStyle   = "rgba(226,232,240,0.42)";
      ctx.lineWidth = 1;
      for (let j = 0; j < ys.length; j += stride) {
        for (let i = 0; i < xs.length; i += stride) {
          const m = magnitude[j][i];
          if (!isFinite(m) || m <= 0) continue;
          const ux = ex[j][i] / m, uy = ey[j][i] / m;
          const len = 4 + 12 * Math.sqrt(Math.min(1, m / maxM));
          const px = sx(xs[i]), py = sy(ys[j]);
          arrow(ctx, px - ux * len / 2, py + uy * len / 2,
                     px + ux * len / 2, py - uy * len / 2, 3.5);
        }
      }
    }

    // charges
    for (const c of result.charges) {
      const px = sx(c.x), py = sy(c.y);
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, Math.PI * 2);
      ctx.fillStyle = c.q >= 0 ? "#ef4444" : "#3b82f6";
      ctx.fill();
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 13px ui-sans-serif, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(c.q >= 0 ? "+" : "−", px, py + 0.5);
    }

    // observation point
    const ox = sx(obs.x), oy = sy(obs.y);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ox - 8, oy); ctx.lineTo(ox + 8, oy);
    ctx.moveTo(ox, oy - 8); ctx.lineTo(ox, oy + 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox, oy, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#fbbf24";
    ctx.fill();
  }, [result, bounds, obs, showLines, showVectors]);

  return (
    <div className="flex flex-col items-center">
      <canvas ref={ref} className="w-full rounded-lg" />
      <button className="btn-ghost mt-2" disabled={!result} onClick={() => {
        const link = document.createElement("a");
        link.download = "electric-field.png";
        link.href = ref.current.toDataURL("image/png");
        link.click();
      }}>Download field graph (PNG)</button>
      <p className="mt-2 text-[11px] text-slate-500">
        x (m) → &nbsp;·&nbsp; y (m) ↑ &nbsp;·&nbsp; arrows show field direction,
        length ∝ √|E| &nbsp;·&nbsp; yellow cross = observation point
      </p>
    </div>
  );
}
