import os

from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import physics
from validation import run_all

app = Flask(__name__)
CORS(app, origins=os.environ.get("CLIENT_ORIGIN", "http://localhost:5173").split(","))
NANO = 1e-9
MAX_CHARGES = 20
MAX_GRID_SIZE = 201


def _to_si(payload):
    return [{"q": float(c.get("q", 0)) * NANO,
             "x": float(c.get("x", 0)),
             "y": float(c.get("y", 0))} for c in payload]


def _validate_payload(data):
    if not isinstance(data, dict) or not isinstance(data.get("charges"), list):
        return "charges[] is required"
    charges = data["charges"]
    if not charges or len(charges) > MAX_CHARGES:
        return f"provide 1 to {MAX_CHARGES} charges"
    for index, charge in enumerate(charges):
        if not isinstance(charge, dict):
            return f"charges[{index}] must be an object"
        for key in ("q", "x", "y"):
            try:
                value = float(charge[key])
            except (KeyError, TypeError, ValueError):
                return f"charges[{index}].{key} must be a finite number"
            if not np.isfinite(value):
                return f"charges[{index}].{key} must be a finite number"
        if abs(float(charge["q"])) > 1000:
            return f"charges[{index}].q out of range (|q| ≤ 1000 nC)"

    obs = data.get("observation", {"x": 0, "y": 0})
    if not isinstance(obs, dict):
        return "observation must contain finite x and y values"
    try:
        if not np.isfinite(float(obs["x"])) or not np.isfinite(float(obs["y"])):
            return "observation must contain finite x and y values"
    except (KeyError, TypeError, ValueError):
        return "observation must contain finite x and y values"

    bounds = data.get("bounds", {"x": [-2, 2], "y": [-2, 2]})
    try:
        limits = [float(bounds[axis][side]) for axis in ("x", "y") for side in (0, 1)]
        if not np.all(np.isfinite(limits)) or limits[0] >= limits[1] or limits[2] >= limits[3]:
            return "bounds must have finite min and max values with min < max"
    except (KeyError, IndexError, TypeError, ValueError):
        return "bounds must have finite min and max values with min < max"

    try:
        nx, ny = int(data.get("nx", 81)), int(data.get("ny", 81))
        if not (8 <= nx <= MAX_GRID_SIZE and 8 <= ny <= MAX_GRID_SIZE):
            return f"grid dimensions must be between 8 and {MAX_GRID_SIZE}"
    except (TypeError, ValueError, OverflowError):
        return "grid dimensions must be integers"
    return None


@app.get("/health")
@app.get("/api/health")
def health():
    return jsonify(status="ok", engine="python-numpy", k=physics.K)


@app.get("/api/validate")
@app.get("/api/physics/validate")
def validate():
    return jsonify(cases=run_all())


@app.post("/api/simulate")
@app.post("/api/physics/simulate")
def simulate():
    d = request.get_json(silent=True)
    invalid = _validate_payload(d)
    if invalid:
        return jsonify(error=invalid), 400
    charges = _to_si(d.get("charges", []))
    obs     = d.get("observation", {"x": 0.0, "y": 0.0})
    bounds  = d.get("bounds", {"x": [-2, 2], "y": [-2, 2]})
    nx      = int(d.get("nx", 81))
    ny      = int(d.get("ny", 81))

    E = physics.field_at(charges, (obs["x"], obs["y"]))
    V = physics.potential_at(charges, (obs["x"], obs["y"]))
    xs, ys, EX, EY, EM, VG = physics.grid(charges, bounds, nx, ny)
    lines = physics.field_lines(charges, bounds)

    return jsonify({
        "observation": obs,
        "field": {
            "ex": float(E[0]), "ey": float(E[1]),
            "magnitude": float(np.hypot(*E)),
            "angle": float(np.degrees(np.arctan2(E[1], E[0]))),
        },
        "potential": float(V),
        "grid": {
            "x": xs.tolist(), "y": ys.tolist(),
            "ex": EX.tolist(), "ey": EY.tolist(),
            "magnitude": EM.tolist(), "potential": VG.tolist(),
        },
        "fieldLines": [ln.tolist() for ln in lines],
        "charges": [{"q": c["q"] / NANO, "x": c["x"], "y": c["y"]} for c in charges],
        "constants": {"k": physics.K, "rMin": physics.R_MIN},
    })


@app.get("/api/physics/info")
def physics_info():
    return jsonify({
        "topic": "Electric field and potential from point charges (Coulomb's law)",
        "equation": "E = k Σ[qᵢ(r − rᵢ)/|r − rᵢ|³]; V = k Σ[qᵢ/|r − rᵢ|]",
        "method": "Coulomb's law with superposition on a two-dimensional sampled grid",
        "inputs": {"charge": "nC", "position": "m", "observationPoint": "m"},
        "outputs": {"field": "N/C", "potential": "V"},
        "constants": {"k": physics.K, "kUnit": "N·m²/C²", "softeningRadius": physics.R_MIN, "radiusUnit": "m"},
        "assumptions": [
            "Point charges are stationary in vacuum.",
            "The two-dimensional plot is a cross-section of a three-dimensional field.",
            "Distances below 1 mm use a 1 mm softening radius to keep results finite.",
        ],
    })


if __name__ == "__main__":
    app.run(port=int(os.environ.get("PORT", 5000)), debug=False)
