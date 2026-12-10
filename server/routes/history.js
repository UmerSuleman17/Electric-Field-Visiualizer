// Simulation history — stores configurations + results in MongoDB.
// Returns 503 if mongoose isn't connected, so the rest of the app keeps working.
const router = require("express").Router();
const mongoose = require("mongoose");

const Simulation = mongoose.models.Simulation || mongoose.model("Simulation",
  new mongoose.Schema({
    label:       { type: String, default: "Untitled" },
    charges:     [{ q: Number, x: Number, y: Number }],
    observation: { x: Number, y: Number },
    result:      { field: Object, potential: Number },
    createdAt:   { type: Date, default: Date.now },
  }));

/* 503 gate — all history routes require a live DB */
router.use((_req, res, next) =>
  mongoose.connection.readyState === 1
    ? next()
    : res.status(503).json({ error: "Database unavailable" }));

/* POST /api/history — save a configuration + result */
router.post("/", async (req, res) => {
  const { label, charges, observation, result } = req.body || {};
  if (!Array.isArray(charges) || charges.length === 0)
    return res.status(400).json({ error: "charges[] is required" });
  if (!result) return res.status(400).json({ error: "result is required" });

  const doc = await Simulation.create({
    label: String(label || "Untitled").slice(0, 120),
    charges,
    observation: observation ?? { x: 0, y: 0 },
    result,
  });
  res.status(201).json(doc);
});

/* GET /api/history?limit=&offset= — paginated list, newest first */
router.get("/", async (req, res) => {
  const limit  = Math.min(Number(req.query.limit)  || 50, 200);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const [items, total] = await Promise.all([
    Simulation.find().sort({ createdAt: -1 }).skip(offset).limit(limit).lean(),
    Simulation.countDocuments(),
  ]);
  res.json({ total, limit, offset, items });
});

/* GET /api/history/:id — full document */
router.get("/:id", async (req, res) => {
  const doc = await Simulation.findById(req.params.id).lean();
  if (!doc) return res.status(404).json({ error: "not found" });
  res.json(doc);
});

/* DELETE /api/history/:id */
router.delete("/:id", async (req, res) => {
  const doc = await Simulation.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: "not found" });
  res.status(204).end();
});

module.exports = router;