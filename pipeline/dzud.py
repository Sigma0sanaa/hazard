"""Dzud: the chance that a soum loses 6 % or more of its adult livestock, from the winter so far.

Four indicators per 0.1 degree cell, each a z-score clipped to 3, higher meaning worse:
    snow    mean of ln(1 + cm) from 1 November to the day, against the cell's own winters 2001-2020
    cold    mean 13:00 air temperature over the same days, sign turned
    press   ln of sheep units per km2 of pasture, census of the year before the winter, against the other soums
    summer  July-August NDVI before the winter, sign turned
The weights are published (WEIGHTS) and are not fitted: on 14 winters, weights fitted to losses did worse on a winter
they had not seen (docs/DZUD_CHECK.md). Only two numbers per date are fitted, which turn the index into a chance.

A winter is named by the year it starts in. The season is 1 November to 31 March; other days have no score.

    python dzud.py climate      per-cell climate and herd pressure -> model_dzud.npz (from the 26-year cache)
    python dzud.py calibrate    chance, checks -> model.json ["dzud"]
"""
import csv
import datetime as dt
import json
import os
import sys
import warnings

import numpy as np

import common as C
import features as FEAT
import load as L
from fetch_era5 import BANDS, CACHE

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.path.join(HERE, "model.json")
GRIDS = os.path.join(HERE, "model_dzud.npz")
HERDS = os.path.join(HERE, "nso_soums.csv")
SOUMS = os.path.join(HERE, "..", "data", "soums.geojson")

# Correlations with livestock deaths in Nandintsetseg et al. (2018), Sci. Rep. 8:14769, Table 1 (aimags, 2000-2014). Their
# summer term is a rain index, ours is NDVI; hay, the strongest term there (-0.46), has no soum data and is left out.
WEIGHTS = dict(snow=0.41, cold=0.35, press=0.29, summer=0.24)
PARTS = ("snow", "cold", "press", "summer")
CLIP = 3.0
BASELINE = range(2001, 2021)  # winters, by the year they start in
EVENT = 0.06                  # livestock insurance pays from about 6 % (CDKN 2013)
LAST_DAY = 150                # 31 March
NODES = (0, 14, 29, 44, 60, 75, 91, 106, 119, 135, 150)  # days of the season where climate and chance are tabulated
SD_FLOOR = dict(t=0.3, snow=0.1, ndvi=0.01)  # a Gobi cell that had no snow in 20 winters must not score 3 on a trace
SMALL_KM2 = 300               # towns: their registered herds graze the aimag, so they take its density
KM2 = 111.32 ** 2 * C.DX * C.DY


# ------------------------------------------------------------------- season
def winter_of(d):
    if d.month >= 11:
        return d.year
    return d.year - 1 if d.month <= 3 else None


def season_day(d):
    """1 November is 0 and 31 March is 150. 29 February shares day 120 with 1 March, so every winter has the same days."""
    k = (d - dt.date(winter_of(d), 11, 1)).days
    leap = d.month == 3 and (dt.date(d.year, 3, 1) - dt.date(d.year, 2, 28)).days == 2
    return k - 1 if leap else k


def at_node(table, k):
    """Value on season day k, linear between the nodes. table: [node, ...]."""
    i = min(max(int(np.searchsorted(NODES, k, side="right")) - 1, 0), len(NODES) - 2)
    f = (k - NODES[i]) / (NODES[i + 1] - NODES[i])
    return table[i] * (1 - f) + table[i + 1] * f


class Acc:
    """The winter so far: sums of noon temperature and ln(1 + snow) since 1 November. A cell with a missing day is missing."""

    def __init__(self, shape=(C.NY, C.NX)):
        self.n, self.t, self.s = 0, np.zeros(shape), np.zeros(shape)

    def add(self, t, sd):
        self.n += 1
        self.t = self.t + t
        self.s = self.s + np.log1p(np.maximum(sd, 0.0))

    def mean(self):
        return self.t / self.n, self.s / self.n

    def copy(self):
        a = Acc(self.t.shape)
        a.n, a.t, a.s = self.n, self.t.copy(), self.s.copy()
        return a

    def save(self, path):
        np.savez_compressed(path, n=self.n, t=self.t.astype(np.float32), s=self.s.astype(np.float32))

    @staticmethod
    def load(path):
        z = np.load(path)
        a = Acc(z["t"].shape)
        a.n, a.t, a.s = int(z["n"]), z["t"].astype(np.float64), z["s"].astype(np.float64)
        return a


# -------------------------------------------------------------------- index
def zscore(x, mu, sd, floor):
    return np.clip((x - mu) / np.maximum(sd, floor), -CLIP, CLIP)


def index(snow, cold, press, summer):
    z = dict(snow=snow, cold=cold, press=press, summer=summer)
    return sum(WEIGHTS[k] * z[k] for k in PARTS) / sum(WEIGHTS.values())


def weather_z(acc, k, grids):
    """(snow z, cold z) of the winter so far on season day k."""
    t, s = acc.mean()
    return (zscore(s, at_node(grids["s_mu"], k), at_node(grids["s_sd"], k), SD_FLOOR["snow"]),
            -zscore(t, at_node(grids["t_mu"], k), at_node(grids["t_sd"], k), SD_FLOOR["t"]))


def summer_ndvi(y, version=None):
    """July-August NDVI of year y, or None while either month is not in the cache. version: the vegetation cache
    (features.py); None is the one n_mu and n_sd of model_dzud.npz were made from."""
    version = version or (grid_veg(grids()) if os.path.exists(GRIDS) else "v1")
    a = [FEAT.veg(y, m, version)[0] for m in (7, 8)]
    if not all(np.isfinite(v).any() for v in a):
        return None
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)  # cells outside the data in both months
        return np.nanmean(a, axis=0)


def summer_z(ndvi, grids):
    return -zscore(ndvi, grids["n_mu"], grids["n_sd"], SD_FLOOR["ndvi"])


def press_z(winter, grids):
    """Herd pressure of the census of the year before the winter. A census not in the file yet: the latest there is."""
    years = [int(v) for v in grids["p_years"]]
    return grids["press"][years.index(min(max(winter - 1, years[0]), years[-1]))]


# ------------------------------------------------------------------- inputs
def season_days(winter, start=None):
    """(date, noon temperature, snow depth cm) of every day of the season in the cache from `start`, in order. Stops at a gap."""
    ti, si = BANDS.index("t"), BANDS.index("sd")
    start = expect = start or dt.date(winter, 11, 1)
    for y, m in ((winter, 11), (winter, 12), (winter + 1, 1), (winter + 1, 2), (winter + 1, 3)):
        for half, first in (("a", 1), ("b", 17)):
            p = os.path.join(CACHE, "era5", f"{y}{m:02d}{half}.npy")
            if (y, m) < (start.year, start.month):
                continue
            if not os.path.exists(p):
                return
            a = np.load(p, mmap_mode="r")
            t, s = np.array(a[ti], np.float32), np.array(a[si], np.float32)
            for j in range(a.shape[1]):
                d = dt.date(y, m, first + j)
                if d != expect:
                    return
                yield d, t[j], s[j]
                expect = d + dt.timedelta(days=1)


def in_ring(x, y, ring):
    r = np.asarray(ring)
    inside = np.zeros(x.shape, bool)
    for (x1, y1), (x2, y2) in zip(r[:-1], r[1:]):
        if y1 != y2:
            inside ^= ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
    return inside


def polygons(geom):
    return [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]


def area_km2(geom):
    total = 0.0
    for poly in polygons(geom):
        for j, ring in enumerate(poly):
            r = np.asarray(ring)
            x, y = r[:, 0] * 111.32 * np.cos(np.radians(r[:, 1].mean())), r[:, 1] * 111.32
            a = abs(np.dot(x[:-1], y[1:]) - np.dot(x[1:], y[:-1])) / 2
            total += a if j == 0 else -a
    return total


def load_soums():
    """[(properties, km2, flat indices of its cells)]. As js/soums.js: cells whose centre lies inside, else the middle one."""
    X, Y = np.meshgrid(C.LON, C.LAT)
    out = []
    for f in json.load(open(SOUMS, encoding="utf-8"))["features"]:
        m = np.zeros(X.shape, bool)
        for poly in polygons(f["geometry"]):
            q = in_ring(X, Y, poly[0])
            for hole in poly[1:]:
                q &= ~in_ring(X, Y, hole)
            m |= q
        if not m.any():
            p = np.concatenate([np.asarray(poly[0]) for poly in polygons(f["geometry"])])
            lo, hi = p.min(0), p.max(0)
            m[min(C.NY - 1, int((C.NORTH - (lo[1] + hi[1]) / 2) / C.DY)), min(C.NX - 1, int(((lo[0] + hi[0]) / 2 - C.WEST) / C.DX))] = True
        out.append((f["properties"], area_km2(f["geometry"]), np.flatnonzero(m)))
    return out


def soum_of_cell(soums, cells):
    """Soum index of every cell of the country; border cells whose centre lies outside every soum take the nearest one."""
    owner = np.full(C.NY * C.NX, -1)
    for i in sorted(range(len(soums)), key=lambda i: -len(soums[i][2])):  # small soums last: they are not painted over
        owner[soums[i][2]] = i
    own = owner.reshape(C.NY, C.NX)
    r0, c0 = np.nonzero(own >= 0)
    for r, c in zip(*np.nonzero(cells & (own < 0))):
        j = np.argmin((r0 - r) ** 2 + ((c0 - c) * np.cos(np.radians(C.LAT[r]))) ** 2)
        owner[r * C.NX + c] = own[r0[j], c0[j]]
    return owner.reshape(C.NY, C.NX)


def herds():
    """{(soum, year): (stock, loss)} in thousand sheep units, None where not published."""
    num = lambda v: float(v) if v else None
    return {(int(r["soum_index"]), int(r["year"])): (num(r["stock_su"]), num(r["loss_su"])) for r in csv.DictReader(open(HERDS, encoding="utf-8"))}


def pasture_share(s):
    """Share of each cell that is grazed: MODIS land cover, half of bare ground counted."""
    return np.clip(s["lc_grass"] + s["lc_shrub"] + s["lc_savanna"] + s["lc_crop"] + 0.5 * s["lc_barren"], 0.05, 1.0)


def pressure_by_soum(year, soums, share, table):
    """ln sheep units per km2 of pasture, as a z-score across the soums of that census. NaN where there is no herd."""
    stock = np.array([(table.get((i, year)) or (None, None))[0] or np.nan for i in range(len(soums))], float)
    km2 = np.array([a * float(np.mean(share.ravel()[idx])) for _, a, idx in soums])
    town = np.array([a < SMALL_KM2 or p["aimag"] == "Ulaanbaatar" for p, a, _ in soums])
    aimag = np.array([p["aimag"] for p, _, _ in soums])
    dens = stock / km2
    for i in np.flatnonzero(town):
        k = (aimag == aimag[i]) & np.isfinite(stock)
        dens[i] = stock[k].sum() / km2[k].sum() if k.any() else np.nan
    v = np.log(dens * 1000.0)
    v[~np.isfinite(v)] = np.nan
    return np.clip((v - np.nanmean(v)) / np.nanstd(v), -CLIP, CLIP)


# ------------------------------------------------------------------ climate
def climate():
    """Mean and spread of the four inputs per cell, and the herd pressure of every census."""
    s = L.static()
    cells = s["mask"] > 0.02
    T, S = [np.full((len(BASELINE), len(NODES), C.NY, C.NX), np.nan, np.float32) for _ in range(2)]
    for w, winter in enumerate(BASELINE):
        acc = Acc()
        for d, t, sd in season_days(winter):
            acc.add(t, sd)
            k = season_day(d)
            if k in NODES:  # 29 February comes before 1 March; day 120 is not a node
                T[w, NODES.index(k)], S[w, NODES.index(k)] = acc.mean()
        print(winter, acc.n, flush=True)
    veg = FEAT.of(FEAT.section("dzud"))["veg"]  # HAZARD_FEATURES=veg=qa tries the masked summer NDVI
    print("summer NDVI from", veg, flush=True)
    ndvi = np.array([summer_ndvi(y, veg) for y in BASELINE])
    soums = load_soums()
    owner, share, table = soum_of_cell(soums, cells), pasture_share(s), herds()
    years = sorted({y for (_, y), (a, _) in table.items() if a is not None})
    press = press_cells(years, soums, share, table, owner, cells)
    half = lambda a: np.asarray(a, np.float32)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)
        np.savez_compressed(GRIDS, t_mu=half(T.mean(0)), t_sd=half(T.std(0)), s_mu=half(S.mean(0)), s_sd=half(S.std(0)),
                            n_mu=half(np.nanmean(ndvi, 0)), n_sd=half(np.nanstd(ndvi, 0)), press=half(press), p_years=years, nodes=NODES, n_veg=veg)
    print("written", round(os.path.getsize(GRIDS) / 1e6, 1), "MB", "censuses", years[0], years[-1])


def press_cells(years, soums, share, table, owner, cells):
    """Herd pressure of each census on the grid: every cell takes the value of its soum."""
    out = []
    for y in years:
        z = np.append(pressure_by_soum(y, soums, share, table), np.nan)
        out.append(np.where(cells, z[owner], np.nan))
    return out


def smooth(a, km):
    """Gaussian smoothing on the grid, sigma in km. Cells outside the grid count as zero, so weights are smoothed alike."""
    out = np.zeros_like(a)
    n = int(np.ceil(3 * km / (111.32 * C.DY)))
    for d in range(-n, n + 1):
        w = np.exp(-0.5 * (d * C.DY * 111.32 / km) ** 2)
        i = np.arange(max(0, d), min(C.NY, C.NY + d))
        out[i] += w * a[i - d]
    b, out = out, np.zeros_like(a)
    for r in range(C.NY):
        dx = C.DX * 111.32 * np.cos(np.radians(C.LAT[r]))
        m = int(np.ceil(3 * km / dx))
        out[r] = np.convolve(b[r], np.exp(-0.5 * (np.arange(-m, m + 1) * dx / km) ** 2), "same")
    return out


def pressure_smooth(year, soums, share, table, owner, cells, km):
    """The variant of the plan: herds spread over each soum's pasture, then both smoothed, so soum borders do not show."""
    cos = np.cos(np.radians(C.LAT))[:, None]
    past = np.where(cells, share * KM2 * cos, 0.0)
    town = np.array([a < SMALL_KM2 or p["aimag"] == "Ulaanbaatar" for p, a, _ in soums])
    aimag = np.array([p["aimag"] for p, _, _ in soums])
    stock = np.array([(table.get((i, year)) or (None, None))[0] or np.nan for i in range(len(soums))], float)
    herd = np.zeros((C.NY, C.NX))
    for i in np.flatnonzero(np.isfinite(stock)):
        k = np.isin(owner, np.flatnonzero(aimag == aimag[i])) if town[i] else owner == i
        if past[k].sum() > 0:
            herd[k] += stock[i] * past[k] / past[k].sum()
    with np.errstate(divide="ignore", invalid="ignore"):
        v = np.log(1000.0 * smooth(herd, km) / smooth(past, km))
    v[~cells | ~np.isfinite(v)] = np.nan
    m = np.array([np.nanmean(v.ravel()[idx]) if np.isfinite(v.ravel()[idx]).any() else np.nan for _, _, idx in soums])
    return np.clip((v - np.nanmean(m)) / np.nanstd(m), -CLIP, CLIP)


def grids():
    z = np.load(GRIDS)
    return {k: z[k] for k in z.files}


def grid_veg(g):
    """The vegetation cache whose summer NDVI made n_mu and n_sd ("v1" for grids written before it was recorded)."""
    return str(g["n_veg"]) if "n_veg" in g else "v1"


# ------------------------------------------------------------------- chance
def to_score(p, base):
    """Powers of 4 of the odds over the average odds. For a rare event odds and chance are the same, so this is the scale
    of fire and dust; a chance of 12 % needs the odds, or the score could not pass 70."""
    p = np.clip(p, 1e-12, 1 - 1e-12)
    return np.clip(20.0 * (np.log(p / (1 - p) / (base / (1 - base))) / np.log(4.0) + 2.0), 0.0, 100.0)


def to_p(score, base):
    o = base / (1 - base) * 4.0 ** (np.asarray(score, float) / 20.0 - 2.0)
    return o / (1 + o)


def auc(y, s):
    """Area under the ROC curve, ties counted half."""
    n1, n0 = float((y > 0).sum()), float((y <= 0).sum())
    if not n1 or not n0:
        return np.nan
    u, inv, cnt = np.unique(s, return_inverse=True, return_counts=True)
    rank = np.cumsum(cnt) - (cnt - 1) / 2.0
    return float((rank[inv][y > 0].sum() - n1 * (n1 + 1) / 2) / (n1 * n0))


def fit_line(x, y):
    """(a, b) of chance = 1 / (1 + exp(-(a + b x))). A slope below 0 is a date without skill: b = 0, the average chance."""
    import calibrate as K
    a, b = K.logistic_fit(np.column_stack([np.ones(len(x)), x]), y, np.ones(len(x)), ridge=1e-6)
    if b <= 0:
        return float(np.log(y.mean() / (1 - y.mean()))), 0.0
    return float(a), float(b)


def soum_index(g, soums, winters, press):
    """Index at every node as the mean over the cells of each soum, which is what the map shows: [winter, node, soum]."""
    out = np.full((len(winters), len(NODES), len(soums)), np.nan)
    for w, winter in enumerate(winters):
        n = summer_ndvi(winter, grid_veg(g))
        fixed = (press[w], summer_z(n, g))
        acc = Acc()
        for d, t, sd in season_days(winter):
            acc.add(t, sd)
            k = season_day(d)
            if k in NODES:
                v = index(*weather_z(acc, k, g), *fixed).ravel()
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore", RuntimeWarning)
                    out[w, NODES.index(k)] = [np.nanmean(v[idx]) for _, _, idx in soums]
    return out


def losses(soums, winters):
    """Share of the herd of December of the winter lost in the next calendar year, as the NSO counts it."""
    h = herds()
    out = np.full((len(winters), len(soums)), np.nan)
    for w, y in enumerate(winters):
        for i in range(len(soums)):
            stock, loss = (h.get((i, y)) or (None, None))[0], (h.get((i, y + 1)) or (None, None))[1]
            if stock and loss is not None:
                out[w, i] = loss / stock
    return out


def held_out(X, Y):
    """Chance of every soum-winter from a line fitted on the other winters, and the rate of those winters: [winter, soum]."""
    p, clim = np.full(Y.shape, np.nan), np.full(Y.shape, np.nan)
    ok = np.isfinite(X) & np.isfinite(Y)
    for w in range(len(Y)):
        tr = ok.copy()
        tr[w] = False
        y = (Y[tr] >= EVENT).astype(float)
        a, b = fit_line(X[tr], y)
        p[w] = np.where(ok[w], 1 / (1 + np.exp(-(a + b * X[w]))), np.nan)
        clim[w] = np.where(ok[w], y.mean(), np.nan)
    return p, clim


def skill(p, clim, Y):
    ok = np.isfinite(p)
    y = (Y[ok] >= EVENT).astype(float)
    within = [auc((Y[w][ok[w]] >= EVENT) * 1.0, p[w][ok[w]]) for w in range(len(Y)) if (Y[w][ok[w]] >= EVENT).sum() >= 5]
    brier = float(((p[ok] - y) ** 2).mean())
    return dict(n=int(y.sum()), soum_winters=int(ok.sum()), auc=round(auc(y, p[ok]), 3), auc_within=round(float(np.nanmean(within)), 3),
                brier=round(brier, 4), bss=round(1 - brier / float(((clim[ok] - y) ** 2).mean()), 3))


def calibrate():
    import calibrate as K
    g, soums = grids(), load_soums()
    winters = list(range(2011, 2025))
    Y = losses(soums, winters)
    base = float((Y[np.isfinite(Y)] >= EVENT).mean())
    # The variant with smoothed herds is kept only if the check of 31 January is not worse (rule fixed in the plan).
    s = L.static()
    cells = s["mask"] > 0.02
    owner, share, table = soum_of_cell(soums, cells), pasture_share(s), herds()
    years = [int(v) for v in g["p_years"]]
    by_soum = press_cells(years, soums, share, table, owner, cells)  # afresh: model_dzud.npz may hold the variant already
    X = soum_index(g, soums, winters, [by_soum[years.index(y - 1)] for y in winters])
    Xs = soum_index(g, soums, winters, [pressure_smooth(y - 1, soums, share, table, owner, cells, 25.0) for y in winters])
    jan = NODES.index(91)
    plain, smoothed = [skill(*held_out(x[:, jan], Y), Y) for x in (X, Xs)]
    print("31 January, herds by soum", plain, "| smoothed 25 km", smoothed, flush=True)
    use = smoothed["auc"] >= plain["auc"]
    if use:
        X = Xs
    g["press"] = np.asarray([pressure_smooth(y, soums, share, table, owner, cells, 25.0) for y in years] if use else by_soum, np.float32)
    np.savez_compressed(GRIDS, **g)

    a, b, by_node, P, Cl = [], [], {}, [], []
    for k, day in enumerate(NODES):
        ok = np.isfinite(X[:, k]) & np.isfinite(Y)
        ak, bk = fit_line(X[:, k][ok], (Y[ok] >= EVENT).astype(float))
        a.append(ak), b.append(bk)
        p, cl = held_out(X[:, k], Y)
        P.append(p), Cl.append(cl)
        date = dt.date(2022, 11, 1) + dt.timedelta(days=day)
        by_node[f"{date:%m-%d}"] = dict(a=round(ak, 4), b=round(bk, 4), **skill(p, cl, Y))
        print(f"{date:%m-%d}", by_node[f"{date:%m-%d}"], flush=True)

    # Whole season from 15 November, every node counted: what a reader meets on a day picked at random.
    P, Cl, YY = np.array(P[1:]), np.array(Cl[1:]), np.broadcast_to(Y, (len(NODES) - 1, *Y.shape))
    ok = np.isfinite(P)
    y, sc = (YY >= EVENT) & ok, to_score(P, base)
    boot, rng = [], np.random.default_rng(20261124)
    for _ in range(1000):
        w = rng.integers(0, len(winters), len(winters))
        boot.append(auc((y[:, w][ok[:, w]]) * 1.0, P[:, w][ok[:, w]]))
    high = ok & (sc >= 60)
    hits, misses, false = (y & high).sum(), (y & ~high).sum(), (high & ~y).sum()
    rel, gaps = [], []
    for lo in range(0, 100, 10):
        i = ok & (sc >= lo) & (sc < lo + 10 + (lo == 90))
        n, e = int(i.sum()), int((y & i).sum())
        if n:
            rel.append(dict(score=lo, n=n, rate=round(e / n, 3), expected=round(float(P[i].mean()), 3)))
        if e >= 20:
            gaps.append(float(to_score(e / n, base) - sc[i].mean()))
    jan_p = P[jan - 1]
    by_winter = []
    for w, yr in enumerate(winters):
        i = np.isfinite(jan_p[w])
        by_winter.append(dict(winter=f"{yr}/{(yr + 1) % 100:02d}", lost=round(float((Y[w][i] >= EVENT).mean()), 3), expected=round(float(jan_p[w][i].mean()), 3),
                              flagged=round(float((to_score(jan_p[w][i], base) >= 60).mean()), 3), auc=round(auc((Y[w][i] >= EVENT) * 1.0, jan_p[w][i]), 3) if (Y[w][i] >= EVENT).sum() >= 5 else None))
    flat = skill(P.reshape(-1, Y.shape[1]), Cl.reshape(-1, Y.shape[1]), YY.reshape(-1, Y.shape[1]))
    v = dict(reference="NSO adult livestock losses >= 6 % by soum", period="2011/12-2024/25, each winter left out", n=by_node["01-31"]["n"], auc=round(auc(y[ok] * 1.0, P[ok]), 3),
             auc_ci=[round(float(q), 3) for q in np.nanpercentile(boot, [2.5, 97.5])], pod=round(float(hits / (hits + misses)), 3), far=round(float(false / max(hits + false, 1)), 3),
             csi=round(float(hits / (hits + misses + false)), 3), brier=flat["brier"], bss=flat["bss"], share_flagged=round(float(high.sum() / ok.sum()), 4))
    out = dict(weights=WEIGHTS, event=EVENT, nodes=list(NODES), a=a, b=b, base=base, smoothed_km=25 if use else 0, verification=v, u_model=float(np.sqrt(np.mean(np.square(gaps)))),
               by_node=by_node, by_winter_jan31=by_winter, reliability=rel, features=dict(veg=grid_veg(g)))
    K.save_model("dzud", out)
    print(json.dumps(dict(base=base, verification=v, u_model=out["u_model"], gaps=[round(x, 1) for x in gaps], reliability=rel, by_winter=by_winter), indent=1))


if __name__ == "__main__":
    dict(climate=climate, calibrate=calibrate)[sys.argv[1]]()
