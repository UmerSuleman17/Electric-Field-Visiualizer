from validation import CASES, gradient_check, percentage_error, run_all


def test_single_positive():
    result = run_all()[0]["fields"]
    assert result["magnitude"]["error_pct"] < 1e-6
    assert result["potential"]["error_pct"] < 1e-6


def test_single_negative():
    result = run_all()[1]["fields"]
    assert result["ex"]["calculated"] < 0
    assert result["potential"]["calculated"] < 0


def test_two_equal_positive():
    result = run_all()[2]["fields"]
    assert abs(result["ex"]["calculated"]) < 1e-9
    assert result["magnitude"]["error_pct"] < 1e-3


def test_field_is_negative_gradient_of_potential():
    for case in CASES:
        assert gradient_check(case["charges"], case["obs"]) < 1e-3


def test_percentage_error_is_undefined_for_zero_reference():
    assert percentage_error(0.0, 0.0) is None
    assert percentage_error(1.0, 0.0) is None
