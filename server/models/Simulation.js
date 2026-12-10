// Simulation endpoints — validates the payload, proxies to the physics engine.
const router = require("express").Router();
const engine = require("./simulate");

const MAX_CHARGES = Number(process.env.MAX_CHARGES || 20);

function validatePayload(body) {
  if (!body || !Array.isArray(body.charges))   return "charges[] is required";
  if (body.charges.length === 0)               return "at least one charge required";
  if (body.charges.length > MAX_CHARGES)       return `at most ${MAX_CHARGES} charges`;

  for (const [i, c] of body.charges.entries()) {
    for (const k of ["q", "x", "y"])
      if (!Number.isFinite(Number(c[k])))
        return `charges[${i}].${k} must be a finite number`;
    if (Math.abs(Number(c.q)) > 1000)
      return `charges[${i}].q out of range (|q| ≤ 1000 nC)`;
  }

  const obs = body.observation ?? { x: 0, y: 0 };
  if (!Number.isFinite(Number(obs.x)) || !Number.isFinite(Number(obs.y)))
    return "observation.{x,y} must be finite numbers";

  const b = body.bounds ?? { x: [-2, 2], y: [-2, 2] };
  const f = [b.x?.[0], b.x?.[1], b.y?.[0], b.y?.[1]].map(Number);
  if (f.some(v => !Number.isFinite(v)) || f[0] >= f[1] || f[2] >= f[3])
    return "bounds must be {x:[xmin,xmax], y:[ymin,ymax]} with min < max";

  return null;
}

/* POST /api/simulate — Electric field + potential for a charge configuration */
router.post("/simulate", async (req, res) => {
  const err = validatePayload(req.body);
  if (err) return res.status(400).json({ error: err });

  try {
    const data = await engine.simulate(req.body);
    res.json(data);
  } catch (e) {
    const upstream = e.response?.data?.error;
    const status   = e.response?.status === 400 ? 400 : 502;
    res.status(status).json({
      error: upstream
        || (e.code === "ECONNABORTED"
              ? "Physics engine timed out"
              : "Simulation failed"),
    });
  }
});

/* GET /api/validate — test-case table (TC1–TC4) for the UI */
let validateCache = null;
router.get("/validate", async (_req, res) => {
  try {
    if (!validateCache) validateCache = await engine.validate();
    res.json(validateCache);
  } catch {
    res.status(502).json({ error: "Physics engine unavailable" });
  }
});

module.exports = router;