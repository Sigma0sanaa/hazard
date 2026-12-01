"""Cropland soil map (Tarialan.shp, 2014–2015, UTM 48N) to the site's soil file data/soil.geojson.gz.

Run by hand, once, when the map changes:  python3 pipeline/build_soil.py <Tarialan.shp> data/soil.geojson.gz
The owner confirmed the right to publish the map on 2026-12-01 (docs/DATA_SOURCES.md).

Kept per polygon: sub (Sub_id), name (soil name), mech (S_mech, texture), wind (Wind_deg), wat (Wat_deg). Everything
else stays behind. Fixes made on the way, all from reading the data (reports/Тариалангийн хөрсний зургийн код.md):
  * 3 399 names have "?" for "ү" and "ө", and one is Windows-1251 read as Latin-1. Each Sub_id gets its most common
    clean spelling; a broken one is used only when no clean one exists, a Latin-1 one never.
  * Area_ha is wrong in five parts of the map (the Arkhangai part sums to 440 million ha), so areas come from the
    geometry.
Rings are simplified by Douglas–Peucker at 20 m in UTM metres, then taken to WGS84 with 6 decimals (about 0.1 m)."""
import collections
import gzip
import json
import math
import sys

import shapefile
from pyproj import Transformer

TOLERANCE_M = 20.0
UTM48N = 32648


def _dp(pts, tol):
    """Douglas–Peucker on a list of (x, y); keeps the ends."""
    if len(pts) < 3:
        return pts
    (x0, y0), (x1, y1) = pts[0], pts[-1]
    dx, dy = x1 - x0, y1 - y0
    norm = math.hypot(dx, dy)
    best, k = -1.0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs(dy * (x - x0) - dx * (y - y0)) / norm if norm else math.hypot(x - x0, y - y0)
        if d > best:
            best, k = d, i
    if best <= tol:
        return [pts[0], pts[-1]]
    return _dp(pts[: k + 1], tol)[:-1] + _dp(pts[k:], tol)


def simplify_ring(ring, tol=TOLERANCE_M):
    """A closed ring simplified; split at its farthest point from the start so both halves keep their shape."""
    pts = ring[:-1] if ring[0] == ring[-1] else ring
    if len(pts) < 4:
        return list(pts) + [pts[0]]
    far = max(range(len(pts)), key=lambda i: math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]))
    a, b = _dp(pts[: far + 1], tol), _dp(pts[far:] + [pts[0]], tol)
    out = a[:-1] + b
    return out


def _signed_area(ring):
    return sum(ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1] for i in range(len(ring) - 1)) / 2


def _broken(s):
    return any("À" <= ch <= "ÿ" for ch in s)


def clean_names(records):
    """Sub_id -> the name to show."""
    by = collections.defaultdict(collections.Counter)
    for r in records:
        by[r["Sub_id"]][(r["Soil_name"] or "").strip()] += 1
    out = {}
    for sub, names in by.items():
        clean = [(n, c) for n, c in names.most_common() if n and "?" not in n and not _broken(n)]
        usable = [(n, c) for n, c in names.most_common() if n and not _broken(n)]
        out[sub] = (clean or usable or [("", 0)])[0][0]
    return out


def build(src, dst):
    r = shapefile.Reader(src, encoding="utf-8")
    fields = [f[0] for f in r.fields[1:]]
    records = [dict(zip(fields, rec)) for rec in r.records()]
    names = clean_names(records)
    to_ll = Transformer.from_crs(UTM48N, 4326, always_xy=True)
    feats, total_m2 = [], 0.0
    for shape, rec in zip(r.iterShapes(), records):
        parts = list(shape.parts) + [len(shape.points)]
        polys, lost_outer = [], False
        for k in range(len(parts) - 1):
            ring = [tuple(p) for p in shape.points[parts[k]:parts[k + 1]]]
            if len(ring) < 4:
                continue
            area = _signed_area(ring)
            outer = area < 0 or not polys  # shapefile outer rings run clockwise (negative area), holes the other way
            total_m2 += abs(area) if outer else -abs(area)
            if not outer and lost_outer:
                continue  # the hole of a ring that simplification removed
            s = simplify_ring(ring)
            if len(s) < 4:
                lost_outer = outer
                continue
            lost_outer = False
            ll = [[round(x, 6), round(y, 6)] for x, y in (to_ll.transform(px, py) for px, py in s)]
            if outer:
                polys.append([ll])
            else:
                polys[-1].append(ll)
        if not polys:
            continue
        geom = {"type": "Polygon", "coordinates": polys[0]} if len(polys) == 1 else {"type": "MultiPolygon", "coordinates": polys}
        props = {"sub": rec["Sub_id"], "name": names[rec["Sub_id"]], "mech": rec["S_mech"], "wind": rec["Wind_deg"], "wat": rec["Wat_deg"]}
        feats.append({"type": "Feature", "properties": props, "geometry": geom})
    with gzip.open(dst, "wt", encoding="utf-8") as f:
        json.dump({"type": "FeatureCollection", "features": feats}, f, ensure_ascii=False, separators=(",", ":"))
    return {"features": len(feats), "total_ha": total_m2 / 1e4}


if __name__ == "__main__":
    info = build(sys.argv[1], sys.argv[2])
    print(f"{info['features']} polygons, {info['total_ha']:.0f} ha from the geometry")
