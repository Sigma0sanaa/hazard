# Data sources, credit and verification status

"Checked" means read in the issuer's or a documentation page during development. The Open-Meteo data build was run against the live service by the GitHub Actions workflow (22 of 22 points scored); the page and GIBS layers were checked in a real browser.

| Source | Used for | Terms / credit | Status |
|---|---|---|---|
| Open-Meteo forecast API (`api.open-meteo.com/v1/forecast`) | hourly temperature, humidity, wind, precipitation, rain, snow depth; up to 92 past days | Open-Meteo.com, CC BY 4.0; free for non-commercial use with request limits (check open-meteo.com/en/pricing, not reachable here) | Live run succeeded (22/22 points) |
| eic.mn environmental management plans (Baganuur JSC, 2024 and 2026) and the Baganuur mine annual report 2018 (baganuurmine.mn) | prevailing wind, dust monitoring points and readings, main dust source, for the report check of the vegetation box (`VEG_REPORTS`) | Public documents of the Ministry's environmental information centre and of the company; no coordinates of the points | Read during development, quoted in `js/config.js` |
| Open-Meteo air quality API | `dust`, `pm10`, `aerosol_optical_depth` | Must credit CAMS and Open-Meteo. Global domain: CAMS global composition forecast, 0.4° (~45 km), 5-day forecast | Live run succeeded |
| Open-Meteo flood API | `river_discharge`, GloFAS v4, 0.05°, "largest river in a 5 km area", `past_days` 0–92, `forecast_days` up to 210 | GloFAS / Copernicus Emergency Management Service; credit Open-Meteo | Live run succeeded (some points may lack a river, see flags) |
| NASA GIBS WMTS (EPSG:3857, "best") | satellite imagery and overlays | NASA ESDIS asks for acknowledgement: "We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS)." | See layer table |
| NASA FIRMS area API | fire detections (optional, needs free MAP_KEY) | NASA open data; cite NASA FIRMS | URL pattern from documentation knowledge; parser unit-tested on sample CSV |
| geoBoundaries ADM2 (Runfola et al. 2020) | Mongolia outline (`data/mongolia.geojson`), the outer edge of the aimags merged from the soums by `scripts/build_borders.py` since 2026-11-10 | CC BY 3.0 IGO | Built locally; the aimag border now lies on the national border |
| Natural Earth 1:50m via world-atlas 2.0.2 | Mongolia outline until 2026-11-10; still the clip of `data/water.geojson` | Public domain data, ISC package licence | Copied from a verified file |
| Leaflet 1.9.4 | map | BSD-2 (`vendor/leaflet/LICENSE`) | Bundled |
| Microsoft Planetary Computer STAC and data API, Sentinel-2 L2A | summer NDVI and SCL of the mine dust and vegetation box (and the detailed checks) | Copernicus Sentinel data, free and open; Planetary Computer API free without a key | Read in the browser; the box was checked headless with stubbed responses only |
| Open-Meteo archive API (`archive-api.open-meteo.com`), ERA5 | hourly wind, precipitation and soil moisture (0–7 cm) at the mine from 15 May: the emission episodes of the vegetation box; the wind of a chosen hour | Open-Meteo.com, CC BY 4.0; contains modified Copernicus Climate Change Service information | Read in the browser |
| Global Energy Monitor, Global Coal Mine Tracker (gem.wiki) | positions of the coal mines of the vegetation box (Nalaikh from Wikipedia) | CC BY-NC-SA | Read on gem.wiki, 2026-11-12 |
| Cropland soil map `Tarialan.shp` (2014–2015, UTM 48N; most likely compiled for the land agency ALAGaC/ГЗБГЗЗГ, no metadata credit) | soil name, texture and erosion degree of a field in the crop section (`data/soil.geojson.gz`, `pipeline/build_soil.py`) | The project owner confirmed the right to publish it on 2026-12-01; no published licence was found | Codes decoded from the data itself (`reports/Тариалангийн хөрсний зургийн код.md`); texture and erosion meanings are inferences |
| Microsoft Planetary Computer, Sentinel-1 RTC and Sentinel-2 L2A for the crop section | field indices, clear-pass choice (SCL), radar wetness | Copernicus Sentinel data, free and open | Checked in a real browser on 2026-12-01 (Selenge test field) |

## GIBS layers

Layer ids, tile matrix sets and formats below were **read from GIBS's own WMTS GetCapabilities** (EPSG:3857, "best") on 2026-11-03 and the live site was checked in a browser. An earlier version of this project used guessed ids; several were wrong (for example `MODIS_Terra_Thermal_Anomalies_All` is not a PNG layer, `HLS_*_Nadir_BAR_Daily` and `MODIS_Combined_Flood_2-Day_Composite` do not exist).

| Key | Layer id | Matrix set | Notes |
|---|---|---|---|
| truecolor_terra / aqua / viirs | `MODIS_Terra_…`, `MODIS_Aqua_…`, `VIIRS_NOAA21_…` from 2024-02-29, `VIIRS_NOAA20_…` from 2022-01-14, `VIIRS_SNPP_CorrectedReflectance_TrueColor` from 2015-11-24 (Suomi NPP stops at 2026-11-02 in GIBS) | Level9, JPEG | base images |
| fire_viirs | `VIIRS_NOAA21_…` from 2024-01-17, `VIIRS_NOAA20_…` from 2020-01-01, `VIIRS_SNPP_Thermal_Anomalies_375m_All` from 2012-01-20 | **vector tiles** | drawn through GIBS WMS (`wms.cgi`), which renders vector layers as images |
| fire_modis | `MODIS_Combined_Thermal_Anomalies_All` | vector tiles | same, via WMS |
| aod_deepblue | `MODIS_Terra_AOD_Deep_Blue_Combined` | Level6 | Deep Blue AOD works over bright arid land such as the Gobi |
| aod_modis | `MODIS_Combined_Value_Added_AOD` | Level6 | MAIAC AOD |
| dust_airs | `AIRS_L2_Dust_Score_Day` | Level6 | AIRS dust score |
| precip_imerg | `IMERG_Precipitation_Rate` | Level6 | |
| flood_modis / flood_viirs | `MODIS_Combined_Flood_2-Day`, `VIIRS_Combined_Flood_2-Day` | Level9 | NASA LANCE NRT flood products; layer is mostly opaque, shown at 55 % |
| lakes and rivers | JRC Global Surface Water v1.4 on Earth Engine, occurrence >= 50%, traced to `data/water.geojson` by `scripts/build_water.py` | static | replaced OPERA DSWx, whose single-day tiles paint 'not water', cloud and snow classes |
| hls_s30 / hls_l30 | `HLS_S30_…`, `HLS_L30_Nadir_BRDF_Adjusted_Reflectance` | Level12 | 30 m Sentinel-2 / Landsat |

Layers publish with different delays; the page uses the selected UTC date (default: yesterday). Sparse layers answer 404 for tiles without data, which shows as empty tiles, not an error.

## Base maps

Keyless tile layers selectable besides the NASA GIBS imagery (the first three entries of `GIBS.layers` in `js/config.js`). Read 2026-12-01.

| Key | Tiles | Terms / credit | Notes |
|---|---|---|---|
| osm | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | [OSMF tile usage policy](https://operations.osmfoundation.org/policies/tiles/): light use only, visible attribution "© OpenStreetMap contributors" linking to https://www.openstreetmap.org/copyright, valid Referer/User-Agent (browsers send them), no bulk downloading or prefetching. Data ODbL | Thumbnails in the picker are one z5 tile each, loaded only while the picker is open |
| topo | `https://tile.opentopomap.org/{z}/{x}/{y}.png` | Tiles CC-BY-SA ([OSM wiki](https://wiki.openstreetmap.org/wiki/OpenTopoMap) lists CC-BY-SA 3.0); map data © OpenStreetMap contributors, SRTM. New server since January 2026 (tile.opentopomap.org, Top-O-Map); asks big projects to get in touch | Its own terms page (opentopomap.org/about) could not be reached from the build container on 2026-12-01: **to check** |
| s2cloudless | `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg` | Free for non-commercial use with attribution; CC BY-NC-SA 4.0 for 2018+ years ([licence](https://cloudless.eox.at/license-non-commercial)). Contains modified Copernicus Sentinel data 2024 | 2024 layer served at zoom 0–14 in EPSG:3857 ([EOX layer list](https://endurosat.maps.eox.at/)); beyond that the map enlarges the z14 tiles. A 2025 layer was released 2026-06-10 ([EOX](https://eox.at/2026/06/eoxcloudless-2025/)) but its licence was not checked, so 2024 is used. **Non-commercial only: if the site ever becomes commercial, drop this layer** |

**Open checks after deploy:**

- CORS headers of OpenTopoMap and EOX tiles. Missing CORS affects downloads only (they read tiles into a canvas): a download then falls back to MODIS Terra and says so. The on-screen map does not depend on it (its tiles are requested without `crossOrigin`). Confirm in a browser.
- Risk colours on a light base: hazard zones and borders over OSM and topo, whether the risk palette stays legible and the white border edge shows; add a per-base risk opacity only if needed (spec item 6).
- Whether tiles load from the live site (Referer accepted by all three servers).

**Not used:** Google Map Tiles (API key and billing account needed); CARTO basemaps (API key required now, free non-commercial tier 5M tiles/month; sources disagree on the date: a README says "since 2025", [handsondataviz.org](https://handsondataviz.org/carto-basemaps-api-key.html) says enforcement from 2026-09-25; planned as a later step); Esri World Imagery (keyless terms not confirmed).

## Conflicts between sources

- **Sentinel-2 offset rule.** The Planetary Computer's example notebook removes the 1000 offset by date (from 2022-01-25); the Copernicus Data Space forum says the processing baseline decides, since reprocessed archive scenes carry it too. **Governs: the baseline** (`s2:processing_baseline` ≥ 4), used throughout the site.
- **Open-Meteo past days.** The crop section reads up to 92 past days from the forecast API and older days from the ERA5 archive; the archive answered "daily request limit exceeded" once during development, so the frozen-ground test falls back to November–March.

- **GIBS default date.** One GIBS documentation page says a request without a time returns the layer's `<Default>` date; another says it returns the current UTC date, with many empty tiles. **Governs: neither.** The app always sends an explicit date.
- **Open-Meteo air quality resolution.** Documentation lists an 11 km European model and a 45 km global model, not coupled. Mongolia is outside the European domain, so the 0.4° global model applies.
- **EFFIS class limits.** Documented identically by EFFIS, Copernicus and ECMWF pages; a regional study found them poorly discriminating in Greece. Used as-is, flagged for calibration.

## Not used

- Mongolian national standard for PM10 and national hazard thresholds: not checked, so WHO 2021 and US EPA references are used.
- NAMEM station data: no open licence found by the reference project.
