"""Vegetation inputs of the fire and dust models (pipeline/features.py) on a made-up cache.

The legacy choices must give exactly what the code gave before features.py, because the coefficients in model.json
were fitted on that; the other choices are checked on cells whose answer is known."""
import os
import sys
import tempfile

import numpy as np

CACHE = tempfile.mkdtemp()
os.environ["HAZARD_CACHE"] = CACHE
os.environ.pop("HAZARD_FEATURES", None)
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "pipeline"))

import common as C  # noqa: E402
import features as FEAT  # noqa: E402
import load as L  # noqa: E402

rng = np.random.default_rng(1)


def write(kind, y, m, ndvi, sti):
    os.makedirs(os.path.join(CACHE, kind), exist_ok=True)
    np.save(os.path.join(CACHE, kind, f"{y}{m:02d}.npy"), np.stack([ndvi, sti]).astype(np.float16))


def grid(lo, hi):
    return rng.uniform(lo, hi, (C.NY, C.NX)).astype(np.float32)


def old_inputs(y, m):
    """The code before features.py: calibrate.ndvi_prev / dust_features with np.nan_to_num(..., 0.1 / 1.2)."""
    n, t = L.veg(y - (m == 1), 12 if m == 1 else m - 1)
    return np.nan_to_num(n, nan=0.1), np.nan_to_num(t, nan=1.2)


def test_legacy_is_unchanged():
    n, t = grid(-0.1, 0.9), grid(0.5, 3.0)
    n[:5] = np.nan
    t[5:9] = np.inf  # zero b7 over snow in the unmasked product
    t[9:12] = np.nan
    write("veg", 2020, 12, n, t)
    write("veg", 2021, 3, grid(0, 0.5), grid(1, 2))
    f = FEAT.stored({})
    assert FEAT.is_legacy(f) and f["veg"] == "v1"
    for y, m in ((2021, 1), (2021, 4), (2021, 7)):  # December of the year before, March, a month not in the cache
        a, b = FEAT.inputs(y, m, f)
        c, d = old_inputs(y, m)
        assert np.array_equal(a, c) and np.array_equal(b, d), (y, m)
        assert np.isfinite(a).all() and np.isfinite(b).all()
    print("ok test_legacy_is_unchanged")


def test_choice_and_override():
    assert FEAT.stored({"features": {"veg": "qa"}})["veg"] == "qa"
    os.environ["HAZARD_FEATURES"] = "veg=qa"
    try:
        assert FEAT.of({})["veg"] == "qa"
        assert FEAT.stored({})["veg"] == "v1"  # the daily scores never take the override
    finally:
        os.environ.pop("HAZARD_FEATURES")
    try:
        FEAT.parse("veg=max")
        raise AssertionError("an unknown choice must stop the run")
    except SystemExit:
        pass
    print("ok test_choice_and_override")


def test_qa_cache_is_separate():
    write("veg_qa", 2021, 5, np.full((C.NY, C.NX), 0.3, np.float32), np.full((C.NY, C.NX), 1.5, np.float32))
    a, b = FEAT.inputs(2021, 6, {**FEAT.LEGACY, "veg": "qa"})
    assert np.allclose(a, 0.3, atol=1e-3) and np.allclose(b, 1.5, atol=1e-3)
    a, _ = FEAT.inputs(2021, 6, FEAT.LEGACY)  # nothing in veg/ for May: the legacy fill
    assert np.all(a == FEAT.NDVI_FILL)
    print("ok test_qa_cache_is_separate")


def test_climatology_fill():
    """A gap takes the cell's own median of that month; a cell never seen keeps the legacy constant."""
    for y in (2001, 2002, 2003):
        n = np.full((C.NY, C.NX), 0.1 * (y - 2000), np.float32)  # 0.1, 0.2, 0.3: median 0.2
        t = np.full((C.NY, C.NX), 1.0 + (y - 2000), np.float32)  # 2, 3, 4: median 3
        n[0, 0] = t[0, 0] = np.nan                                 # never seen
        write("veg_qa", y, 2, n, t)
    clim = FEAT.climatology("qa", range(2001, 2004))
    assert abs(clim["ndvi_med"][1, 5, 5] - 0.2) < 1e-3 and abs(clim["sti_med"][1, 5, 5] - 3.0) < 1e-2
    assert clim["n_years"][1, 5, 5] == 3 and clim["n_years"][1, 0, 0] == 0
    gap = np.full((C.NY, C.NX), np.nan, np.float32)
    gap[1, 1] = 0.55
    f = {**FEAT.LEGACY, "veg": "qa", "fill": "clim"}
    a, b = FEAT.transform(gap, gap, 2, f, clim)
    assert abs(a[5, 5] - 0.2) < 1e-3 and abs(b[5, 5] - 3.0) < 1e-2  # filled from the climatology
    assert abs(a[1, 1] - 0.55) < 1e-6                              # a value is kept
    assert a[0, 0] == FEAT.NDVI_FILL and b[0, 0] == FEAT.STI_FILL    # nothing to fill from
    try:
        FEAT.transform(gap, gap, 2, {**f, "veg": "v1"})  # no stored file for v1 in the repository
        raise AssertionError("a missing climatology file must stop the run")
    except SystemExit:
        pass
    print("ok test_climatology_fill")


def test_anomalies():
    """z and VCI against hand values; a cell with no climatology is "normal" (z 0, VCI 0.5)."""
    clim = FEAT.climatology("qa", range(2001, 2004))  # February 0.1, 0.2, 0.3 from test_climatology_fill
    x = np.full((C.NY, C.NX), 0.3, np.float32)
    x[2, 2] = 5.0                                   # a wild value is clipped
    sd = float(np.std([0.1, 0.2, 0.3]))
    a, _ = FEAT.transform(x, x, 2, {**FEAT.LEGACY, "veg": "qa", "ndvi": "z"}, clim)
    assert abs(a[5, 5] - 0.1 / sd) < 1e-2 and a[2, 2] == FEAT.Z_CLIP and a[0, 0] == 0.0
    v, _ = FEAT.transform(x, x, 2, {**FEAT.LEGACY, "veg": "qa", "ndvi": "vci"}, clim)
    assert abs(v[5, 5] - 1.0) < 1e-2 and v[2, 2] == 1.0 and v[0, 0] == 0.5
    x[5, 5] = 0.2
    v, _ = FEAT.transform(x, x, 2, {**FEAT.LEGACY, "veg": "qa", "ndvi": "vci"}, clim)
    assert abs(v[5, 5] - 0.5) < 1e-2
    flat = {k: np.zeros_like(c) for k, c in clim.items()}  # sd 0 and max = min: the floors keep it finite
    a, _ = FEAT.transform(x, x, 2, {**FEAT.LEGACY, "veg": "qa", "ndvi": "z"}, flat)
    v, _ = FEAT.transform(x, x, 2, {**FEAT.LEGACY, "veg": "qa", "ndvi": "vci"}, flat)
    assert np.isfinite(a).all() and np.isfinite(v).all()
    gap = np.full((C.NY, C.NX), np.nan, np.float32)  # fill=const: a gap is "normal", not an NDVI of 0.1
    a, _ = FEAT.transform(gap, gap, 2, {**FEAT.LEGACY, "veg": "qa", "ndvi": "z"}, clim)
    v, _ = FEAT.transform(gap, gap, 2, {**FEAT.LEGACY, "veg": "qa", "ndvi": "vci"}, clim)
    assert np.all(a == 0.0) and np.all(v == 0.5)
    print("ok test_anomalies")


if __name__ == "__main__":
    test_legacy_is_unchanged()
    test_choice_and_override()
    test_qa_cache_is_separate()
    test_climatology_fill()
    test_anomalies()
