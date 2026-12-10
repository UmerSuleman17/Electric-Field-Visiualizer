require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const axios = require("axios");

/* ───────────── config ───────────── */
const PORT        = Number(process.env.PORT || 4000);
const PHYSICS_URL = process.env.PHYSICS_URL || "http://localhost:5000";
const MONGO_URI   = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/efield";
const TIMEOUT     = Number(process.env.ENGINE_TIMEOUT_MS || 15000);
const MAX_CHARGES = Number(process.env.MAX_CHARGES || 20);

const app = express();
app.use(cors());
app.use(express.json({ limit: "4mb" }));

/* ───────────── request log ───────────── */
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()}  ${req.method} ${req.originalUrl}`);
  next();
});

/* ───────────── physics-engine client (timeout + 1 retry) ───────────── */
const engine = axios.create({ baseURL: PHYSICS_URL, timeout: TIMEOUT });

async function engineCall(method, path, body, retries = 1) {
  try {
    const { data } = await engine.request({ method, url: path, data: body });
    return data;
  } catch (err) {
    if (retries > 0 && !err.response) {          // network/timeout → retry once
      await new Promise(r => setTimeout(r, 400));
      return engineCall(method, path, body, retries - 1);
    }
    throw err;
  }
}

/* ───────────── database (optional) ───────────── */
let dbReady = false;
mongoose.connection.on("connected", () => { dbReady = true; });
mongoose.connection.on("disconnected", () => { dbReady = false; });
mongoose.connection.on("error", () => { dbReady = false; });
mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 3000 })
  .then(() => { dbReady = true; console.log("✓ MongoDB connected"); })
  .catch(err => console.warn("⚠ MongoDB unavailable — history disabled:", err.message));

const Simulation = mongoose.model(
  "Simulation",
  new mongoose.Schema({
    topic:       { type: String, default: "Electric field and potential" },
    label:       { type: String, default: "Untitled" },
    charges:     [{ q: Number, x: Number, y: Number }],
    observation: { x: Number, y: Number },
    result:      { field: Object, potential: Number },
    validationStatus: { type: String, default: "unvalidated" },
    percentageError: { type: Number, default: null },
    createdAt:   { type: Date, default: Date.now },
  })
);

/* ───────────── validation ───────────── */
function validateSimulationPayload(body) {
  if (!body || !Array.isArray(body.charges))
    return "charges[] is required";
  if (body.charges.length === 0)
    return "at least one charge is required";
  if (body.charges.length > MAX_CHARGES)
    return `at most ${MAX_CHARGES} charges allowed`;

  for (const [i, c] of body.charges.entries()) {
    for (const k of ["q", "x", "y"]) {
      if (!Number.isFinite(Number(c[k])))
        return `charges[${i}].${k} must be a finite number`;
    }
    if (Math.abs(Number(c.q)) > 1000)
      return `charges[${i}].q out of range (|q| ≤ 1000 nC)`;
  }

  const obs = body.observation ?? { x: 0, y: 0 };
  if (!Number.isFinite(Number(obs.x)) || !Number.isFinite(Number(obs.y)))
    return "observation.{x,y} must be finite numbers";

  const b = body.bounds ?? { x: [-2, 2], y: [-2, 2] };
  const flat = [b.x?.[0], b.x?.[1], b.y?.[0], b.y?.[1]].map(Number);
  if (flat.some(v => !Number.isFinite(v)) || flat[0] >= flat[1] || flat[2] >= flat[3])
    return "bounds must be {x:[xmin,xmax], y:[ymin,ymax]} with min < max";

  return null;
}

/* ───────────── health ───────────── */
app.get("/api/health", async (_req, res) => {
  let flask = "unreachable";
  try {
    const { data } = await engine.get("/api/health", { timeout: 2000 });
    flask = data?.status || "ok";
  } catch { /* leave as unreachable */ }

  const body = {
    express: "ok",
    mongo:   dbReady ? "connected" : "unavailable",
    engine:  flask,
  };
  const healthy = flask === "ok";
  res.status(healthy ? 200 : 503).json(body);
});

app.get("/api/topic", async (_req, res) => {
  try {
    const { data } = await engine.get("/api/physics/info");
    res.json(data);
  } catch {
    res.status(502).json({ error: "Physics engine unavailable" });
  }
});

/* ───────────── validation results (cached — engine is deterministic) ───────────── */
let validateCache = null;
app.get("/api/validate", async (_req, res) => {
  try {
    if (!validateCache) validateCache = await engineCall("get", "/api/validate");
    res.json(validateCache);
  } catch {
    res.status(502).json({ error: "Physics engine unavailable" });
  }
});

/* ───────────── simulate ───────────── */
app.post(["/api/simulate", "/api/simulations/run"], async (req, res) => {
  const invalid = validateSimulationPayload(req.body);
  if (invalid) return res.status(400).json({ error: invalid });

  try {
    const { saveHistory, ...payload } = req.body;
    const data = await engineCall("post", "/api/physics/simulate", payload);
    if (saveHistory && dbReady) {
      const doc = await Simulation.create({
        label: String(req.body.label || "Simulation").slice(0, 120),
        charges: req.body.charges,
        observation: req.body.observation ?? { x: 0, y: 0 },
        result: { field: data.field, potential: data.potential },
      });
      data.simulationId = String(doc._id);
      data.historySaved = true;
    } else if (saveHistory) {
      data.historySaved = false;
    }
    res.json(data);
  } catch (err) {
    const upstream = err.response?.data?.error;
    const status   = err.response?.status === 400 ? 400 : 502;
    res.status(status).json({
      error: upstream || (err.code === "ECONNABORTED"
        ? "Physics engine timed out"
        : "Simulation failed"),
    });
  }
});

/* ───────────── history ───────────── */
const isDbConnected = () => dbReady && mongoose.connection.readyState === 1;
const requireDb = (_req, res, next) =>
  isDbConnected() ? next() : res.status(503).json({ error: "Database unavailable" });
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch((err) => {
    if (err?.name?.startsWith("Mongo")) {
      return res.status(503).json({ error: "Database unavailable" });
    }
    next(err);
  });

app.post(["/api/history", "/api/simulations"], requireDb, asyncHandler(async (req, res) => {
  const invalid = validateSimulationPayload(req.body);
  if (invalid) return res.status(400).json({ error: invalid });
  if (!req.body.result) return res.status(400).json({ error: "result is required" });

  const doc = await Simulation.create({
    label:       String(req.body.label || "Untitled").slice(0, 120),
    charges:     req.body.charges,
    observation: req.body.observation ?? { x: 0, y: 0 },
    result:      req.body.result,
  });
  res.status(201).json(doc);
}));

app.get(["/api/history", "/api/simulations"], requireDb, asyncHandler(async (req, res) => {
  const limit  = Math.min(Number(req.query.limit)  || 50, 200);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const [items, total] = await Promise.all([
    Simulation.find().sort({ createdAt: -1 }).skip(offset).limit(limit).lean(),
    Simulation.countDocuments(),
  ]);
  res.json({ total, limit, offset, items });
}));

app.get(["/api/history/:id", "/api/simulations/:id"], requireDb, asyncHandler(async (req, res) => {
  const doc = await Simulation.findById(req.params.id).lean();
  if (!doc) return res.status(404).json({ error: "not found" });
  res.json(doc);
}));

app.delete(["/api/history/:id", "/api/simulations/:id"], requireDb, asyncHandler(async (req, res) => {
  const doc = await Simulation.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: "not found" });
  res.status(204).end();
}));

/* ───────────── 404 + error handler ───────────── */
app.use((_req, res) => res.status(404).json({ error: "not found" }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "internal server error" });
});

/* ───────────── boot + graceful shutdown ───────────── */
const server = app.listen(PORT, () =>
  console.log(`✓ Express on http://localhost:${PORT}  →  engine ${PHYSICS_URL}`));

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, async () => {
    console.log(`\n${sig} — shutting down`);
    server.close();
    await mongoose.connection.close().catch(() => {});
    process.exit(0);
  });
}
