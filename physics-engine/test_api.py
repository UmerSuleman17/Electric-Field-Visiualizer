from app import app


client = app.test_client()


def test_physics_info_exposes_model_equation_and_si_units():
    response = client.get("/api/physics/info")

    assert response.status_code == 200
    data = response.get_json()
    assert "Coulomb" in data["topic"]
    assert "N/C" in data["outputs"]["field"]


def test_physics_simulation_rejects_empty_charge_list():
    response = client.post("/api/physics/simulate", json={"charges": []})

    assert response.status_code == 400
    assert "charge" in response.get_json()["error"].lower()
