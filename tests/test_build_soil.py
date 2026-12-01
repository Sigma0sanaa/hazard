"""Cropland soil map to the site's soil file (pipeline/build_soil.py), on a made-up shapefile in UTM 48N.

Needs pyshp and pyproj (pipeline/requirements.txt). Run: python3 tests/test_build_soil.py"""
import gzip
import json
import os
import sys
import tempfile

import shapefile

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "pipeline"))
import build_soil as B  # noqa: E402

PRJ = ('PROJCS["WGS_1984_UTM_Zone_48N",GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],'
       'PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",500000.0],'
       'PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",105.0],PARAMETER["Scale_Factor",0.9996],'
       'PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]')


def square(x0, y0, side, extra=0):
    """A square ring; `extra` points along the bottom edge that simplification must drop."""
    bottom = [(x0 + side * k / (extra + 1), y0 + (0.5 if k % 2 else 0)) for k in range(1, extra + 1)]
    return [(x0, y0), *bottom, (x0 + side, y0), (x0 + side, y0 + side), (x0, y0 + side), (x0, y0)]


def make(path):
    w = shapefile.Writer(path, shapeType=shapefile.POLYGON, encoding="utf-8")
    for name, kind, size in [("Sub_id", "N", 9), ("S_mech", "N", 9), ("Wind_deg", "N", 9), ("Wat_deg", "N", 9), ("Area_ha", "F", 19), ("Soil_name", "C", 254)]:
        w.field(name, kind, size, 2 if kind == "F" else 0)
    # the central meridian 105 E is x = 500 000; 5 550 000 m north is about 50.1 N
    w.poly([square(500000, 5550000, 1000, extra=20)]); w.record(2203, 64, 1000, 1100, 999999.0, "Жинхэнэ х?рэн х?рс")
    w.poly([square(501000, 5550000, 1000)]); w.record(2203, 64, 1003, 1100, 1.0, "Жинхэнэ хүрэн хөрс")
    w.poly([square(502000, 5550000, 1000)]); w.record(2203, 66, 1000, 1100, 1.0, "Жинхэнэ хүрэн хөрс")
    w.poly([square(503000, 5550000, 1000)]); w.record(2202, 65, 1000, 1100, 1.0, "Õýýðèéí õ¿ðýí õºðñ")
    w.poly([square(504000, 5550000, 1000)]); w.record(2202, 65, 1000, 1100, 1.0, "Хар х?рэн х?рс")
    w.close()
    with open(path + ".prj", "w") as f:
        f.write(PRJ)


def main():
    d = tempfile.mkdtemp()
    src, dst = os.path.join(d, "t"), os.path.join(d, "soil.geojson.gz")
    make(src)
    info = B.build(src + ".shp", dst)
    with gzip.open(dst, "rt", encoding="utf-8") as f:
        fc = json.load(f)
    feats = fc["features"]
    assert len(feats) == 5, len(feats)
    p = feats[0]["properties"]
    assert set(p) == {"sub", "name", "mech", "wind", "wat"}, p
    assert p["name"] == "Жинхэнэ хүрэн хөрс", p["name"]  # the clean spelling of the same Sub_id replaces the "?" one
    assert feats[3]["properties"]["name"] == "Хар х?рэн х?рс", feats[3]["properties"]["name"]  # broken encoding is never chosen
    lon, lat = feats[0]["geometry"]["coordinates"][0][0]
    assert abs(lon - 105.0) < 1e-6 and 50.0 < lat < 50.2, (lon, lat)  # x = 500 000 lies on the central meridian
    assert len(feats[0]["geometry"]["coordinates"][0]) == 5, len(feats[0]["geometry"]["coordinates"][0])  # 0.5 m wiggles are gone
    assert abs(info["total_ha"] - 500) < 1, info  # from the geometry, not Area_ha
    print("ok: build_soil")


if __name__ == "__main__":
    main()
