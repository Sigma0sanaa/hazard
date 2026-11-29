"""How the MODIS MCD43A4 vegetation inputs enter the fire and dust models.

Every choice has a legacy value, which is what the fitted coefficients in model.json were made with. A section of
model.json without a "features" entry is read with the legacy values, so changing this file changes no score until
calibrate.py is run again and writes the new entry next to its new coefficients. For an experiment the environment
variable HAZARD_FEATURES overrides the choices, e.g.

    HAZARD_FEATURES="veg=qa" python calibrate.py dust

    veg    v1     cache veg/: monthly NDVI median and STI maximum, no quality or snow mask (legacy)
           qa     cache veg_qa/: pixels with BRDF_Albedo_Band_Mandatory_Quality <= 1 in bands 1, 2, 6, 7 and
                  NDSI_snow = (b4 - b6)/(b4 + b6) <= 0.4, b7 > 0; NDVI and STI both monthly medians (fetch_obs.py)
"""
import os

import numpy as np

import load as L

HERE = os.path.dirname(__file__)
LEGACY = dict(veg="v1")
CHOICES = dict(veg=("v1", "qa"))
NDVI_FILL, STI_FILL = 0.1, 1.2      # the legacy constants for a missing value
CACHE_DIR = dict(v1="veg", qa="veg_qa")


def section(name):
    """A section of model.json, {} when there is none."""
    import json
    p = os.path.join(HERE, "model.json")
    return (json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}).get(name, {})


def needed_versions():
    """Vegetation caches the stored models read: the daily job fetches each of them."""
    out = {stored(section(h))["veg"] for h in ("fire", "dust")}
    p = os.path.join(HERE, "model_dzud.npz")  # the dzud summer term follows its own grids (dzud.grid_veg)
    out.add(str(np.load(p)["n_veg"]) if os.path.exists(p) and "n_veg" in np.load(p).files else "v1")
    return sorted(out)


def parse(text):
    out = {}
    for part in filter(None, (p.strip() for p in (text or "").split(","))):
        k, _, v = part.partition("=")
        if k not in CHOICES or v not in CHOICES[k]:
            raise SystemExit(f"HAZARD_FEATURES: unknown {part!r}; choices {CHOICES}")
        out[k] = v
    return out


def of(section):
    """Feature choices for a model.json section (dict), with the environment override on top."""
    f = dict(LEGACY)
    f.update((section or {}).get("features", {}))
    f.update(parse(os.environ.get("HAZARD_FEATURES")))
    return f


def stored(section):
    """Feature choices the coefficients of a model.json section were fitted with. No environment override: the daily
    scores must use what the coefficients were made with."""
    f = dict(LEGACY)
    f.update((section or {}).get("features", {}))
    return f


def is_legacy(f):
    return all(f[k] == LEGACY[k] for k in LEGACY)


def veg(y, m, version):
    """(ndvi, sti) of a month from the cache of that version, NaN grids where missing."""
    return L.veg(y, m, CACHE_DIR[version])


def prev_month(y, m):
    """The month before (y, m): the current month is not complete in near real time."""
    return (y - 1, 12) if m == 1 else (y, m - 1)


def transform(ndvi, sti, m, f, clim=None):
    """The model inputs of calendar month m (1..12) from the raw grids, under the choices f."""
    n = np.where(np.isfinite(ndvi), ndvi, NDVI_FILL)
    t = np.where(np.isfinite(sti), sti, STI_FILL)
    return n.astype(np.float32), t.astype(np.float32)


def inputs(y, m, f, clim=None):
    """(greenness, dry vegetation) used for a day in month m of year y: the previous month's grids, transformed."""
    py, pm = prev_month(y, m)
    n, t = veg(py, pm, f["veg"])
    return transform(n, t, pm, f, clim)
