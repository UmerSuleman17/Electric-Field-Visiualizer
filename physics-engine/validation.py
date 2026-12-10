"""Reference cases and independent checks for the electrostatics model."""
import numpy as np

from physics import field_at, potential_at

CASES = [
    dict(id=1, name="Single positive charge", obs=(1.0, 0.0), charges=[dict(q=1e-9, x=0.0, y=0.0)], ref=dict(ex=8.99, ey=0.0, magnitude=8.99, potential=8.99)),
    dict(id=2, name="Single negative charge", obs=(1.0, 0.0), charges=[dict(q=-1e-9, x=0.0, y=0.0)], ref=dict(ex=-8.99, ey=0.0, magnitude=8.99, potential=-8.99)),
    dict(id=3, name="Two equal positive charges", obs=(0.0, 1.0), charges=[dict(q=1e-9, x=-0.5, y=0.0), dict(q=1e-9, x=0.5, y=0.0)], ref=dict(ex=0.0, ey=12.8654, magnitude=12.8654, potential=16.0818)),
    dict(id=4, name="Electric dipole (+q, −q)", obs=(0.0, 1.0), charges=[dict(q=1e-9, x=-0.5, y=0.0), dict(q=-1e-9, x=0.5, y=0.0)], ref=dict(ex=6.4327, ey=0.0, magnitude=6.4327, potential=0.0)),
]


def percentage_error(calculated, reference):
    """Return percent error, or None when the reference is zero."""
    if abs(reference) < 1e-12:
        return None
    return abs((calculated - reference) / reference) * 100.0


def gradient_check(charges, obs, h=1e-6):
    """Compare E with −∇V using central differences."""
    x, y = obs
    ex, ey = field_at(charges, obs)
    gx = -(potential_at(charges, (x + h, y)) - potential_at(charges, (x - h, y))) / (2 * h)
    gy = -(potential_at(charges, (x, y + h)) - potential_at(charges, (x, y - h))) / (2 * h)
    scale = max(np.hypot(ex, ey), 1e-9)
    return float(np.hypot(gx - ex, gy - ey) / scale * 100.0)


def run_all():
    results = []
    for case in CASES:
        e = field_at(case["charges"], case["obs"])
        v = potential_at(case["charges"], case["obs"])
        calculated = dict(ex=float(e[0]), ey=float(e[1]), magnitude=float(np.hypot(*e)), potential=float(v))
        fields = {key: dict(calculated=round(calculated[key], 6), reference=case["ref"][key],
                            error_pct=percentage_error(calculated[key], case["ref"][key]))
                  for key in calculated}
        results.append(dict(id=case["id"], name=case["name"],
                            charges=[dict(q=round(charge["q"] / 1e-9, 6), x=charge["x"], y=charge["y"])
                                     for charge in case["charges"]],
                            observation=dict(x=case["obs"][0], y=case["obs"][1]),
                            fields=fields,
                            gradient_check_pct=round(gradient_check(case["charges"], case["obs"]), 8)))
    return results
