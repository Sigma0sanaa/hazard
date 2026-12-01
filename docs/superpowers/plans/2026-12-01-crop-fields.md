# «Тариалан»: тариаланчийн талбайн хяналт · ажлын төлөвлөгөө

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** «Тариалан» цэсийг нээж, тариаланч олон талбай нэмж, талбай бүрийн хамгийн сүүлийн цэвэр Sentinel-2 индекс, улирлын муруй, Sentinel-1 харьцангуй нойтрол, цаг агаар, хөрс, 3D-г хөтөч дотроо харна.

**Architecture:** Шинэ `js/crop/` хавтас: цэвэр функцтэй модулиуд (индекс, геометр, зураг сонголт, радар, цаг агаар, хөрс, хадгалалт) ба DOM-той хоёр модуль (самбар, зурах хэрэгсэл). Өгөгдлийг одоо байгаа `js/aoi/stac.js`-ээр Planetary Computer-оос, `js/sim3d/inputs.js`-ийн хэв маягаар Open-Meteo-оос авна. Хөрсийг нэг удаа ажиллах `pipeline/build_soil.py` нь `data/soil.geojson.gz` болгоно. `js/app.js` «crop»-г `SOON`-оос гаргаж, тусдаа ажлын талбар болгон нээнэ.

**Tech Stack:** ES modules, Leaflet (vendor), three.js (vendor, 3D), IndexedDB; Python 3 + pyshp + pyproj (нэг удаагийн скрипт). Шинэ JS сан нэмэхгүй.

**Spec:** [docs/superpowers/specs/2026-12-01-crop-fields-design.md](../specs/2026-12-01-crop-fields-design.md)

## Global Constraints

- Салбар `claude/quirky-newton-nuk374`. `main` руу шууд түлхэхгүй, эзэмшигчийн зөвшөөрөлгүй нэгтгэхгүй.
- Дэлгэцийн бичиг бүр mn, en хоёр хэлтэй (`js/ui_text.js`-ийн `U.mn` / `U.en`).
- L2A офсет: `Number(item.properties["s2:processing_baseline"]) >= 4` бол бүх зурваст −1000. Ойлт = (DN − офсет)/10000.
- Үүл: талбай доторх SCL ∈ `CLOUDY_SCL` (0, 3, 8, 9, 10, 11) пикселийг хасна. «Цэвэр зураг» = талбайн пикселийн ≥ 80 % цэвэр.
- Талбай ≤ 100 км² (10 000 га). Улирал 4-р сарын 1-ээс эхэлнэ. Улирлын муруйн түүх 2017 оноос.
- Өгөгдөлгүй пиксел/өдөрт утга харуулахгүй, «өгөгдөлгүй» гэж бичнэ. Таамагласан NDVI хийхгүй. «Ган», «муу» гэсэн үгэн дүгнэлт байхгүй.
- Талбайн геометр хөтчөөс гарахгүй; гадагш зөвхөн bbox, төвийн цэг явна.
- Радарын нойтрол: «Хөрсний гадаргын (~5 см) харьцангуй нойтрол, радараас. Хөрсний бодит чийг биш.» Хөлдүү (0–7 см хөрсний температур ≤ 0 °C) эсвэл цастай (snow_depth > 0) өдөр харуулахгүй.
- Элэгдлийн код 1000/1100 → «бүртгээгүй» (элэгдэлгүй биш).
- Тест: `node --test` (бүх тест тэнцэнэ), Python `python3 tests/test_*.py`.

## Review Focus

1. Талбай хоёр Sentinel-2 хавтангийн зааг дээр: нэг дамжлагын хэд хэдэн item нийлж, пиксел дутуу гарахгүй. → Task 4 (`passes` + `into` дүүргэлт тест)
2. Улиралд нэг ч цэвэр зураг байхгүй (4-р сарын эхэн, эсвэл 7-р сар): самбар хоосон зураг биш «энэ улиралд цэвэр зураг алга» гэж бичнэ. → Task 4 (`latestClear([]) === null`), Task 8
3. Импорт хийсэн GeoJSON нь MultiPolygon, нүхтэй, эсвэл координат нь UTM (тоо > 180): уншихгүй, учрыг хэлнэ. → Task 2
4. Хуучин (baseline < 4) ба шинэ зураг нэг улиралд холилдох: муруйд үсрэлт гарахгүй. → Task 1 (хоёр baseline-ийн тест)
5. Радарын стек дахь ганц тойрог замтай 3-аас цөөн зураг: 0–100 % тооцохгүй, «радарын түүх хүрэлцэхгүй». → Task 5

---

### Task 1: Индексийн бүртгэл ба томьёо

**Files:**
- Create: `js/crop/indices.js`
- Test: `tests/crop_indices.test.mjs`

**Interfaces:**
- Produces:
  - `INDICES: Array<{ id, name: {mn,en}, bands: string[], scale: 10|20, range: [lo, hi], simple: boolean, source: string, compute(b): number, expr(off: boolean): string }>` — `b` нь зурвасын ойлтын объект `{B02,B03,...}`, `expr` нь Planetary Computer data API-ийн `expression` (ойлтоор, офсеттой эсэхээр).
  - `indexById(id)`, `SIMPLE = ["msavi2","ndvi","ndre","ndmi","mndwi"]`, `defaultIndex({ sown: "YYYY-MM-DD"|null, day: "YYYY-MM-DD" }) -> id`.
  - `ref(band, off) -> string` = `off ? "((B*1.0-1000)/10000)" : "(B*1.0/10000)"` (B-г зурвасын нэрээр).
  - `indexQuery(id, item) -> { expression, asset_as_band: "True" }`.

- [ ] **Step 1: Write the failing test** — `tests/crop_indices.test.mjs` (одоо байгаа тестийн `check()` хэв маягаар):
  - NDVI: B08 0.5, B04 0.0833 → 0.714 (±0.001).
  - `indexQuery("ndvi", baseline "05.10")` expression нь `-1000` агуулна; "02.14" бол агуулахгүй.
  - Офсетгүй DN-ээр буруу тооцвол 0.455 гардаг жишээг `compute` бус шууд DN-ээр харуулж, `ref`-ийн офсет хасалтаар 0.714 гарахыг шалгах (DN B08 6000, B04 1833.3, baseline ≥ 4).
  - MSAVI2(B08 0.3, B04 0.1) = ½[2·0.3+1 − √((1.6)² − 8·0.2)] = 0.2 (±1e-9).
  - ARVI2 = −0.18 + 1.17·NDVI; RBNDVI хуваарь `NIR + (Red + Blue)`.
  - `defaultIndex({sown:"2026-05-10", day:"2026-06-10"}) === "msavi2"`, `day:"2026-07-10"` → `"ndre"`; `sown:null, day:"2026-06-19"` → `"msavi2"`, `"2026-06-21"` → `"ndre"`.
  - Бүртгэлийн бүх индекс `source` хоосон биш; `bands` бүгд Sentinel-2 L2A-ийн B01–B12, B8A дотор.
- [ ] **Step 2:** `node --test tests/crop_indices.test.mjs` → FAIL (module not found).
- [ ] **Step 3: Implement** `js/crop/indices.js`. Энгийн таван индекс дизайны хүснэгтээс. Мэргэжлийн (`simple:false`) зөвхөн: EVI = 2.5(N−R)/(N+6R−7.5B+1) (Huete 2002), SAVI L=0.5 (Huete 1988), GNDVI (Gitelson 1996), CIgreen = B8/B3 − 1, CIred-edge = B7/B5 − 1 (Gitelson 2003), MTCI = (B6−B5)/(B5−B4) (Dash & Curran 2004), ARVI2, RBNDVI (Wang 2007), NBR = (B8−B12)/(B8+B12), NDWI = (B3−B8)/(B3+B8) (McFeeters 1996). `defaultIndex`: тариалснаас < 45 хоног → msavi2, бусад → ndre; огноо мэдэгдэхгүй бол 6-р сарын 20 хүртэл msavi2. Хуваарь 0 бол NaN.
- [ ] **Step 4:** `node --test tests/crop_indices.test.mjs` → PASS.
- [ ] **Step 5: Commit** `feat(crop): index registry with offset-aware expressions`

### Task 2: Талбайн геометр, импорт/экспорт

**Files:**
- Create: `js/crop/field.js`
- Test: `tests/crop_field.test.mjs`

**Interfaces:**
- Consumes: `polygonAreaKm2`, `pointInPolygon` (`js/geo.js`), `makeGrid` (`js/aoi/raster.js`).
- Produces:
  - `FIELD = { maxKm2: 100 }`, `CROPS = ["wheat","rapeseed","potato","fodder","other"]`.
  - `newField({ name, crop, sown, ring: [[lat,lon],...] }) -> { id, name, crop, sown: string|null, fallowYears: number[], ring, created, updated }` (`id` = `crypto.randomUUID()`).
  - `fieldBox(f) -> {s,n,w,e}`, `fieldHa(f) -> number`, `checkRing(ring) -> null | "few"|"big"|"outside"` (≥ 3 орой; ≤ 100 км²; Монголын bbox 41–53°N, 87–120°E дотор).
  - `fieldMask(f, g) -> Uint8Array` (пикселийн төв талбай дотор бол 1).
  - `toGeoJSON(fields) -> FeatureCollection`, `fromGeoJSON(obj) -> { fields, errors: string[] }` (Polygon-ийн гадна цагираг л; MultiPolygon → хэсэг бүр тусдаа талбай; |lon| > 180 эсвэл |lat| > 90 → алдаа "not_wgs84").
  - `fromKml(text) -> { fields, errors }` (`<Polygon><outerBoundaryIs>…<coordinates>`).
- [ ] **Step 1: Write the failing test:** 1 км × 1 км дөрвөлжин (50°N) → 100 га (±1 %); 3-аас цөөн орой → "few"; 11 км × 11 км → "big"; UTM координаттай GeoJSON → errors ["not_wgs84"], fields []; MultiPolygon 2 хэсэг → 2 талбай; маск: 10 м торон дээр 1 км² дөрвөлжин ~10 000 пиксел (±2 %); `fromGeoJSON(toGeoJSON(x))` нэр, таримал, геометрийг хадгална; KML жишээ → 1 талбай.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement** `js/crop/field.js`.
- [ ] **Step 4:** run → PASS.
- [ ] **Step 5: Commit** `feat(crop): field geometry, import and export`

### Task 3: Хадгалалт (IndexedDB, нэвтрэлтэд бэлэн)

**Files:**
- Create: `js/crop/store.js`
- Test: `tests/crop_store.test.mjs`

**Interfaces:**
- Produces: `createStore(backend = idbBackend()) -> { list(): Promise<Field[]>, get(id), put(field), remove(id), cacheGet(key), cachePut(key, value) }`; `memoryBackend()` (тестэд, ирээдүйн серверийн хувилбарт ижил хэлбэр). `idbBackend()` DB нэр `hw-crop`, store `fields`, `cache`.
- [ ] **Step 1:** test (memoryBackend): put → list 1; put ижил id → шинэчлэгдэж `updated` өснө; remove → list 0; cachePut/cacheGet буцаана; remove нь тухайн талбайн `id:` угтвартай кэшийг устгана.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(crop): field store with IndexedDB and memory backends`

### Task 4: Зураг сонголт, индекс татах, улирлын муруй

**Files:**
- Create: `js/crop/scenes.js`
- Test: `tests/crop_scenes.test.mjs`

**Interfaces:**
- Consumes: `search`, `passes`, `bandOnGrid`, `floatOnGrid` (`js/aoi/stac.js`); `makeGrid`, `CLOUDY_SCL`; `fieldBox`, `fieldMask`; `indexQuery`, `indexById`.
- Produces:
  - `clearShare(scl: Float32Array, mask: Uint8Array) -> number|null` (маскын доторх цэвэр хувь; маскын бүх пиксел NaN бол null).
  - `latestClear(list: {date, share}[]) -> {date, share}|null` (share ≥ 0.8 хамгийн сүүлийнх).
  - `fieldStats(values, mask) -> { mean, median, p10, p90, n } | null`.
  - `async seasonPasses(field, year, now) -> { date, items, share }[]` (STAC `sentinel-2-l2a`, 4-р сарын 1 – өнөөдөр/10-р сарын 31; SCL-ийг 60 м-ийн бүдүүн торон дээр уншиж хувийг тооцно — `flood.js`-ийн `cg` хэв маяг).
  - `async indexRaster(field, pass, id) -> { grid, values: Float32Array, mask }` (`floatOnGrid` + `indexQuery`; масклагдаагүй, үүлтэй пиксел NaN).
  - `async seasonSeries(field, id, year, store) -> { date, mean }[]` (кэш түлхүүр `${field.id}:${id}:${year}`; кэштэй огноог дахин татахгүй).
- [ ] **Step 1:** pure функцүүдийн тест: `clearShare` (10 пикселээс 8 цэвэр, маск 10 → 0.8; SCL 9 = үүл); `latestClear` 0.79-ийг алгасна, хоосон → null; `fieldStats` медиан, NaN хасна, n=0 → null; хоёр item-ийн `into` дүүргэлт (Review Focus 1) нь `bandOnGrid`-ийн одоогийн зан төлвийг ашиглах тул `passes`-ийн бүлэглэлт (1 цагийн дотор) шалгах.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(crop): clear-scene selection, field index rasters and season series`

### Task 5: Радарын харьцангуй нойтрол

**Files:**
- Create: `js/crop/radar.js`
- Test: `tests/crop_radar.test.mjs`

**Interfaces:**
- Produces:
  - `RADAR = { months: 12, minScenes: 3, lo: 5, hi: 95 }`.
  - `relativeWetness(stack: Float32Array[], latest: Float32Array) -> Float32Array` (пиксел бүр: (v − p5)/(p95 − p5)·100, 0–100-д хавчина; стек < 3 эсвэл p95 = p5 → NaN). VV-г dB-ээр.
  - `async wetnessFor(field, now) -> { date, orbit, values, grid, mask } | { reason: "few_scenes"|"frozen"|"none" }` — `sentinel-1-rtc`, хамгийн сүүлийн зургийн `sat:relative_orbit`-той ижил тойрог замын өмнөх 12 сарын зургууд; хөлдүү/цастайг Task 6-ийн `frozenOn(field, date)`-ээр.
- [ ] **Step 1:** test: 5 зургийн стек [−20,−18,−16,−14,−12] ба latest −16 → ойролцоогоор 50; latest −25 → 0; стек 2 → NaN; бүх утга тэнцүү → NaN.
- [ ] **Step 2:** FAIL. **Step 3:** implement (pXX-ийг шугаман интерполяцтай хувиар). **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(crop): Sentinel-1 relative wetness by change detection`

### Task 6: Цаг агаар ба хөлдүү хөрс

**Files:**
- Create: `js/crop/weather.js`
- Test: `tests/crop_weather.test.mjs`

**Interfaces:**
- Consumes: `API`, `TZ` (`js/config.js`).
- Produces:
  - `weatherUrl({lat, lon}, now) -> string` (forecast API, `past_days=30`, `forecast_days=3`, `daily=precipitation_sum,temperature_2m_max`, `hourly=soil_temperature_0_to_7cm,snow_depth,soil_moisture_0_to_7cm`, timezone `TZ`).
  - `summarize(json, today) -> { rain7, rain30, next3: {rain, tmax}, soil0to7 }` (өгөгдөлгүй өдөр → тухайн нийлбэр null).
  - `frozenFrom(json, date) -> boolean` (тухайн өдрийн хөрсний температурын дундаж ≤ 0 эсвэл snow_depth > 0).
  - `async fieldWeather(field) -> { summary, raw }`, `async frozenOn(field, date) -> boolean` (≥ 85 хоногийн өмнөх огноонд archive API-г `weatherPlan`-ийн дүрмээр).
- [ ] **Step 1:** fixture JSON (30 + 3 өдөр) дээр: rain7, rain30 нийлбэр; null агуулсан долоо хоног → null; frozen: −1 °C → true, snow 0.02 м → true.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(crop): field weather summary and frozen-ground test`

### Task 7: Хөрсний өгөгдөл

**Files:**
- Create: `pipeline/build_soil.py`, `js/crop/soil.js`, `data/soil.geojson.gz` (скриптийн гаралт)
- Modify: `pipeline/requirements.txt` (`pyshp`, `pyproj`)
- Test: `tests/test_build_soil.py`, `tests/crop_soil.test.mjs`

**Interfaces:**
- Produces (Python): `python3 pipeline/build_soil.py <Tarialan.shp> data/soil.geojson.gz`. Гаралтын feature properties: `sub` (Sub_id), `name` (Sub_id бүрийн «?»-гүй хамгийн олон нэр; «Õýýðèéí…» мэт эвдэрсэн нэрийг хасна), `mech` (S_mech), `wind`, `wat`. UTM 48N → WGS84 (pyproj), Douglas–Peucker 20 м, 6 оронтой координат. Нийт талбайг геометрээс (Area_ha-аас биш) хэвлэнэ.
- Produces (JS):
  - `MECH = { 63: "heavy_loam", 64: "light_loam", 65: "medium_loam", 66: "sandy_loam", 67: "sand" }` (бусад → "unknown"; «таамаг, легенд олдоогүй» тайлбартай).
  - `PAW_PCT = { sand: 5, sandy_loam: 10, light_loam: 14, medium_loam: 14, heavy_loam: 14, clay: 12 }` (Saxton & Rawls 2006, «ерөнхий хүснэгт, Монголд хэмжээгүй»).
  - `erosionLabel(wind, wat) -> "none_recorded" | { wind: 1..5|null, water: 1..5|null }` (1000/1100 → none_recorded).
  - `async loadSoil() -> FeatureCollection | null` (файл байхгүй → null).
  - `soilOfField(fc, field, g) -> { parts: [{ sub, name, mech, share }], erosion } | null` (пикселийн төвөөр талбайн хувь).
  - `topWaterMm(wetPct, mech, depthCm = 20) -> number` (wetPct/100 · PAW_PCT/100 · depth·10).
- [ ] **Step 1:** Python тест: зохиомол 2 полигонтой shapefile-ийг тест дотор `shapefile.Writer`-ээр UTM 48N-д үүсгэж, скриптийн функц `build(src, dst)` WGS84 рүү зөв (105°E, 0 → central meridian шалгалт) хөрвүүлж, «х?рс»-ийг «хөрс» болгож, Area_ha-г үл тоомсорлохыг шалгах. JS тест: `topWaterMm(60, 66) ≈ 12` (60 %·10 %·200 мм), `topWaterMm(60, 64) ≈ 16.8`; `erosionLabel(1000,1100) === "none_recorded"`; `soilOfField` хоёр хөрстэй талбайд 0.5/0.5.
- [ ] **Step 2:** FAIL. **Step 3:** implement; дараа нь `python3 pipeline/build_soil.py <scratchpad>/tarialan_zip/Tarialan.shp data/soil.geojson.gz` ажиллуулж хэмжээг (≤ 5 МБ байх ёстой; хэтэрвэл тэвчээрийг 40 м болго) шалгах.
- [ ] **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(crop): soil layer from the cropland soil map`

### Task 8: Самбар, зурах хэрэгсэл, байршил, апптай холбох

**Files:**
- Create: `js/crop/draw.js`, `js/crop/panel.js`, `css/crop.css`
- Modify: `js/app.js` (`SOON` → `["pasture"]`, «crop» сонгоход `enterCrop()`/`leaveCrop()`; эрсдэлийн давхарга, огнооны мөр, легендийг нууж, rectdraw-ийг `isBlocked`-оор хаана), `index.html` (`<details id="crop-box">` эсвэл `<section id="crop-app">` зүүн самбарт, `css/crop.css`), `js/ui_text.js` (mn/en бичиг)
- Test: `tests/crop_draw.test.mjs`

**Interfaces:**
- Consumes: Task 1–7-ийн бүх Produces.
- Produces:
  - `initPolyDraw(map, { onDone(ring), onCancel, env = window }) -> { start(), stop(), active() }` — товшилтоор орой, давхар товшилт/«Дуусгах» товчоор дуусгана, Esc цуцална (`js/tools.js`-ийн олон өнцөгт хэрэгслийн зан төлөв).
  - `locate({ timeoutMs = 30000, wantM = 30 }) -> Promise<{lat, lon, acc} | { reason: "denied"|"timeout"|"coarse", best }>` (`watchPosition`, нарийвчлал ≤ 30 м болмогц буцаана).
  - `createCropPanel({ map, t, store, root }) -> { open(), close() }`.
- Самбарын агуулга (дизайны зургаар): талбайн жагсаалт (нэр, таримал, га, сонгосон индексийн дундаж ба өөрчлөлт, огноо + «N хоногийн өмнө»); «+ Талбай нэмэх» → «Миний байршил» / «Зурах» / «Файлаас»; талбай засах (нэр, таримал, тариалсан огноо, «энэ жил уринш»), устгах (батлах асуулттай); талбайн цонх: индекс сонгогч (энгийн 5 + «Мэргэжлийн» доторх бусад), «үнэмлэхүй / талбайн дундажтай харьцуулсан» шкал, газрын зураг дээр талбайгаар хайчилсан растер (`L.imageOverlay`, canvas), улирлын муруй (SVG; өмнөх жилүүд саарал), «Өөрчлөлт» (сүүлийн хоёр цэвэр зургийн зөрүү), «Нойтрол», «Ус» (MNDWI), цаг агаар, хөрс, «Файл болгон татах/оруулах».
  - Цэвэр зураг байхгүй → «энэ улиралд цэвэр зураг алга»; уринш → «уринш: бага утга хэвийн».
- [ ] **Step 1:** `tests/crop_draw.test.mjs`: Leaflet-гүй жижиг хуурамч `map` (on/off, үйл явдал дуудах) дээр 3 товшилт + давхар товшилт → `onDone` 3 оройтой; 2 товшилт + давхар → `onDone` дуудагдахгүй; Esc → `onCancel`. `locate`: хуурамч `navigator.geolocation` (100 м → 20 м) → 20 м-ийн цэг; алдаа code 1 → "denied".
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Гараар: `python3 -m http.server 8080`, Playwright (`deviceScaleFactor: 1`)-ээр «Тариалан» → Шаамарын ойролцоо (50.1°N, 106.2°E) талбай зурж, индекс, муруй гарахыг screenshot-оор шалгах; бүх `node --test` PASS.
- [ ] **Step 6: Commit** `feat(crop): crop workspace panel, polygon drawing and geolocation`

### Task 9: 3D харагдац

**Files:**
- Create: `js/crop/field3d.js`
- Modify: `js/crop/panel.js` («3D» товч)
- Test: `tests/crop_field3d.test.mjs`

**Interfaces:**
- Consumes: `createScene`, `autoExaggeration` (`js/sim3d/scene.js`), `grid3d`, `terrain` (`js/sim3d/inputs.js`), Task 4-ийн `indexRaster`.
- Produces: `colorize(values, grid, mask, palette, range) -> HTMLCanvasElement|OffscreenCanvas` (талбайн гадна тунгалаг); `async openField3d(container, field, pass, id)` — `scene.setGround(g, z, canvas)`; талбайн эргэн тойронд 20 % зай. Шинэ загварчлал байхгүй.
- [ ] **Step 1:** `colorize`-ийн тест (`createCanvas`-ийг тарилгаар, тестэд хуурамч 2D context): маскаас гадна alpha 0, range-ийн доод утга палитрын эхний өнгө.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Гараар Playwright-ээр 3D цонх нээгдэж, газрын гадарга дээр өнгө харагдахыг шалгах.
- [ ] **Step 6: Commit** `feat(crop): 3D view of a field index on the terrain`

### Task 10: Баримт бичиг

**Files:**
- Modify: `docs/METHODS.md` («Тариалан» хэсэг: индексүүд, томьёо, эх сурвалж, лекцийн засварууд ба хассан индексүүд + шалтгаан, үүл, радар, хөрс, хязгаар), `docs/DATA_SOURCES.md` (Sentinel-2 L2A, Sentinel-1 RTC, Open-Meteo, хөрсний зураг 2014–2015, эзэмшигчийн зөвшөөрөл 2026-12-01), `docs/LIMITATIONS.md` (зургийн давтамж 2–4/сар, 7-р сар 0–1; 2027 S2A; S_mech таамаг; элэгдэл 4.8 %; PAW ерөнхий хүснэгт), `js/sources.js` (хөрсний зураг).
- [ ] **Step 1:** бичих. **Step 2:** `node --test` PASS. **Step 3: Commit** `docs(crop): methods, sources and limits of the crop section`
