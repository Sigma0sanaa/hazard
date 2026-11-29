"""How the MODIS MCD43A4 vegetation inputs enter the fire and dust models.

Every choice has a legacy value, which is what the fitted coefficients in model.json were made with. A section of
model.json without a "features" entry is read with the legacy values, so changing this file changes no score until
calibrate.py is run again and writes the new entry next to its new coefficients. For an experiment the environment
variable HAZARD_FEATURES overrides the choices, e.g.

    HAZARD_FEATURES="veg=qa,fill=clim,ndvi=z" python calibrate.py dust

    veg    v1     cache veg/: monthly NDVI median and STI maximum, no quality or snow mask (legacy)
           qa     cache veg_qa/: pixels with BRDF_Albedo_Band_Mandatory_Quality <= 1 in bands 1, 2, 6, 7 and
                  NDSI_snow = (b4 - b6)/(b4 + b6) <= 0.4, b7 > 0; NDVI and STI both monthly medians (fetch_obs.py)
    fill   const  missing NDVI 0.1, missing STI 1.2 (legacy)
           clim   missing values from the cell's own median of that calendar month over the baseline years 2001-2020;
                  the constants stay only where a cell has no value in any year (lakes, permanent snow)
    ndvi   raw    NDVI itself (legacy)
           z      the cell's own z-score of that calendar month, (NDVI - mean) / max(sd, 0.01), clipped to +-3: the
                  logic of the dzud summer term (pipeline/dzud.py, n_mu / n_sd)
           vci    Vegetation Condition Index (Kogan 1995) of the cell and month, (NDVI - min) / (max - min), 0..1
                  (Kogan's 0..100 divided by 100, so the coefficient has the size of the raw NDVI one)

The monthly climatology is kept in model_veg_<veg>.npz, written by `python calibrate.py vegclim`, because the daily
job holds only the last two months of the cache.
"""
import os
import warnings

import numpy as np

import common as C
import load as L

HERE = os.path.dirname(__file__)
LEGACY = dict(veg="v1", fill="const", ndvi="raw")
CHOICES = dict(veg=("v1", "qa"), fill=("const", "clim"), ndvi=("raw", "z", "vci"))
NDVI_FILL, STI_FILL = 0.1, 1.2      # the legacy constants, kept as the last resort where a cell has no climatology
BASELINE = range(2001, 2021)        # the dzud summer term uses the same 20 years
SD_FLOOR, Z_CLIP = 0.01, 3.0        # as SD_FLOOR["ndvi"] and CLIP of pipeline/dzud.py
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


def climatology(version, years=BASELINE):
    """Per-cell statistics of each calendar month over `years`: dict of float32 [12, NY, NX]."""
    nd = {k: [] for k in range(12)}
    st = {k: [] for k in range(12)}
    for y in years:
        for m in range(1, 13):
            n, t = veg(y, m, version)
            if np.isfinite(n).any():
                nd[m - 1].append(n)
                st[m - 1].append(t)
    keys = ("ndvi_med", "ndvi_mu", "ndvi_sd", "ndvi_min", "ndvi_max", "sti_med", "n_years")
    out = {k: [] for k in keys}
    empty = np.full((1, C.NY, C.NX), np.nan, np.float32)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)  # cells never seen in a month (lakes, snow all month)
        for k in range(12):
            a = np.array(nd[k]) if nd[k] else empty
            b = np.array(st[k]) if st[k] else empty
            out["ndvi_med"].append(np.nanmedian(a, 0))
            out["ndvi_mu"].append(np.nanmean(a, 0))
            out["ndvi_sd"].append(np.nanstd(a, 0))
            out["ndvi_min"].append(np.nanmin(a, 0))
            out["ndvi_max"].append(np.nanmax(a, 0))
            out["sti_med"].append(np.nanmedian(b, 0))
            out["n_years"].append(np.isfinite(a).sum(0))
    return {k: np.array(v, np.float32) for k, v in out.items()}


def clim_path(version):
    return os.path.join(HERE, f"model_veg_{version}.npz")


def save_climatology(version, clim, years=BASELINE):
    np.savez_compressed(clim_path(version), years=np.array(list(years)), **{k: v.astype(np.float16) for k, v in clim.items()})


_CLIM = {}


def stored_climatology(version):
    if version not in _CLIM:
        p = clim_path(version)
        if not os.path.exists(p):
            raise SystemExit(f"{p} is missing: run `HAZARD_FEATURES=veg={version} python calibrate.py vegclim` first")
        z = np.load(p)
        _CLIM[version] = {k: z[k].astype(np.float32) for k in z.files if k != "years"}
    return _CLIM[version]


def needs_climatology(f):
    return f["fill"] == "clim" or f["ndvi"] != "raw"


def transform(ndvi, sti, m, f, clim=None):
    """The model inputs of calendar month m (1..12) from the raw grids, under the choices f.
    clim: a climatology (climatology()); None reads the stored one when the choices need it."""
    n, t = np.array(ndvi, np.float32), np.array(sti, np.float32)
    if needs_climatology(f) and clim is None:
        clim = stored_climatology(f["veg"])
    if f["fill"] == "clim":
        n = np.where(np.isfinite(n), n, clim["ndvi_med"][m - 1])
        t = np.where(np.isfinite(t), t, clim["sti_med"][m - 1])
    unknown = ~np.isfinite(n)  # no value and nothing to fill from: an anomaly calls it normal, not 0.1
    n = np.where(unknown, NDVI_FILL, n)
    t = np.where(np.isfinite(t), t, STI_FILL)
    k = m - 1
    if f["ndvi"] == "z":
        mu, sd = clim["ndvi_mu"][k], clim["ndvi_sd"][k]
        ok = np.isfinite(mu) & np.isfinite(sd) & ~unknown
        n = np.where(ok, np.clip((n - np.where(ok, mu, 0.0)) / np.maximum(np.where(ok, sd, 1.0), SD_FLOOR), -Z_CLIP, Z_CLIP), 0.0)
    elif f["ndvi"] == "vci":
        lo, hi = clim["ndvi_min"][k], clim["ndvi_max"][k]
        ok = np.isfinite(lo) & np.isfinite(hi) & ~unknown
        n = np.where(ok, np.clip((n - np.where(ok, lo, 0.0)) / np.maximum(np.where(ok, hi - lo, 1.0), SD_FLOOR), 0.0, 1.0), 0.5)
    return n.astype(np.float32), t.astype(np.float32)


def inputs(y, m, f, clim=None):
    """(greenness, dry vegetation) used for a day in month m of year y: the previous month's grids, transformed."""
    py, pm = prev_month(y, m)
    n, t = veg(py, pm, f["veg"])
    return transform(n, t, pm, f, clim)
