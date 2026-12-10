"""
Core electrostatics engine — SI units (metres, coulombs, volts).
Implements Coulomb's law + superposition:
    E_i = k q_i (P - r_i) / |P - r_i|^3
    V_i = k q_i / |P - r_i|
"""
import numpy as np

K     = 8.99e9   # N·m²/C²
R_MIN = 1e-3     # softening radius (m) — guards 1/0 exactly at a charge


def _arrays(charges):
    if not charges:
        return np.zeros(0), np.zeros((0, 2))
    q = np.array([c["q"] for c in charges], float)
    p = np.array([[c["x"], c["y"]] for c in charges], float)
    return q, p


def field_at(charges, point):
    """Total electric field vector (N/C) at `point`."""
    q, pos = _arrays(charges)
    if q.size == 0:
        return np.zeros(2)
    d = np.asarray(point, float) - pos                       # (n,2)
    r = np.maximum(np.linalg.norm(d, axis=1), R_MIN)
    return K * ((q / r**3)[:, None] * d).sum(axis=0)


def potential_at(charges, point):
    """Total electric potential (V) at `point` — scalar superposition."""
    q, pos = _arrays(charges)
    if q.size == 0:
        return 0.0
    r = np.maximum(np.linalg.norm(np.asarray(point, float) - pos, axis=1), R_MIN)
    return float(K * (q / r).sum())


def grid(charges, bounds, nx=81, ny=81):
    """Field + potential sampled on a regular (ny × nx) mesh."""
    xs = np.linspace(bounds["x"][0], bounds["x"][1], nx)
    ys = np.linspace(bounds["y"][0], bounds["y"][1], ny)
    X, Y = np.meshgrid(xs, ys)
    pts = np.stack([X.ravel(), Y.ravel()], axis=1)           # (N,2)
    q, pos = _arrays(charges)

    if q.size:
        d = pts[:, None, :] - pos[None, :, :]                # (N,n,2)
        r = np.maximum(np.linalg.norm(d, axis=2), R_MIN)     # (N,n)
        w = q[None, :] / r**3
        ex = K * (w * d[..., 0]).sum(axis=1)
        ey = K * (w * d[..., 1]).sum(axis=1)
        v  = K * (q[None, :] / r).sum(axis=1)
    else:
        ex = ey = v = np.zeros(pts.shape[0])

    return (xs, ys,
            ex.reshape(ny, nx), ey.reshape(ny, nx),
            np.hypot(ex, ey).reshape(ny, nx), v.reshape(ny, nx))


def _unit(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-12 else np.zeros_like(v)


def _rk4(charges, p, h):
    """One arc-length step of length |h| along the field line."""
    k1 = _unit(field_at(charges, p))
    k2 = _unit(field_at(charges, p + 0.5 * h * k1))
    k3 = _unit(field_at(charges, p + 0.5 * h * k2))
    k4 = _unit(field_at(charges, p + h * k3))
    return p + (h / 6.0) * (k1 + 2 * k2 + 2 * k3 + k4)


def field_lines(charges, bounds, per_charge=12, step=0.03,
                max_steps=700, seed_r=0.07):
    """Trace field lines. Seeds at positive charges; if none, traces
    backwards from negative charges."""
    q, pos = _arrays(charges)
    if q.size == 0:
        return []

    seeds = [i for i in range(len(q)) if q[i] > 0]
    direction = 1.0
    if not seeds:                                  # all-negative config
        seeds = [i for i in range(len(q)) if q[i] < 0]
        direction = -1.0
    if not seeds:
        return []

    x0, x1 = bounds["x"]; y0, y1 = bounds["y"]
    lines = []
    for i in seeds:
        for k in range(per_charge):
            a = 2 * np.pi * k / per_charge
            p = pos[i] + seed_r * np.array([np.cos(a), np.sin(a)])
            path = [p.copy()]
            for _ in range(max_steps):
                p = _rk4(charges, p, step * direction)
                if not (x0 <= p[0] <= x1 and y0 <= p[1] <= y1):
                    break
                path.append(p.copy())
                if np.min(np.linalg.norm(pos - p, axis=1)) < seed_r * 0.8:
                    break                          # terminated on a charge
            if len(path) > 2:
                lines.append(np.array(path))
    return lines