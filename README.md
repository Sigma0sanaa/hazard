# Mongolia hazard watch · Монгол орны гамшгийн эрсдэлийн хяналт

**Open it online / Онлайнаар нээх: https://sigma0sanaa.github.io/hazard/**

© 2026 А.Ариунсанаа (Ariunsanaa A.). Код: MIT лиценз ([LICENSE](LICENSE)); `gee_app/` GPL-2.0. / Code: MIT licence; `gee_app/` GPL-2.0.

Монгол улс даяар үер, түймэр, шороон шуурга, зудын (11–3 сар) эрсдэлийг 2001 оноос өнөөг хүртэл өдөр бүрээр 0.1° торон дээр харуулна. Тооцоог Google Earth Engine-ийн олон хиймэл дагуулын өгөгдлөөр хийсэн. Зүүн товчоор чирж талбай сонгоход олон жилийн статистик, алдааны боломжит утга гарна. Эрсдэл бүрийн «i» товч арга зүй, материалыг нээнэ. / Daily flood, wildfire, dust and (November to March) dzud risk zones for all of Mongolia since 2001 from Earth Engine. Drag with the left button for long-term statistics and possible error.

* **3D загвар ба бичлэг / 3D model and video:** талбай зурж, үер, түймэр, шороон шуурганы «3D загварчлал» хэсгийн «3D загвар ба бичлэг» товчийг дарвал 30 м-ийн газрын гадарга дээр ус урсах, гал тархах, тоос босохыг цагаар тоглуулж, MP4/WebM бичлэг болгон татна. Загварын тооцоо, ажиглалт биш. / Draw an area and press "3D model and video" in the "3D model" section of flood, wildfire or dust: water flow, fire spread or dust on the 30 m terrain, hour by hour, downloadable as MP4/WebM. A model run, not an observation. Methods: [docs/METHODS.md](docs/METHODS.md) ("3D model of a drawn area").
* **Тариалан ба туслах / Crops and the helper:** «Тариалан» хэсэг газрын зургийг өөрөө талбай руу ойртуулахгүй: талбайн нэр эсвэл «Бүгдийг газрын зураг дээр харах» дээр дарахад л очно. Хажуу самбарын «Талбай нэмэх» хэсэгт шинэ талбай нэмэх гурван арга (газрын зураг дээр зурах, миний байршил, файлаас) байна. Утсаар зурах үед эрсдэлийн мөр, баруун талын товчнууд, мэдэгдэл, туслахын бөмбөлөг автоматаар нуугдаж, огноо сонгогч хураагдаж, самбар дээд талд нэг мөр заавар ба товчнууд болж багасна; газрын зураг хангалттай томроогүй бол эхлээд томруулахыг сануулна. Талбай хаагдах эсвэл цуцлахад бүгд буцаж гарна. Баруун доод буланд жижиг туслах (нахиа) дэлгэц дээрх индекс, өөрчлөлт, цаг агаарыг тайлбарлаж, юу хийхийг зөвлөж, асуултад хариулна; шинэ цонх нээгдэхэд үр дүнг халхлахгүй сул зай руу зөөлөн шилжинэ. Туслах нь дүрэмд суурилсан (`js/crop/helper_brain.js`), хиймэл оюун ухааны үйлчилгээ дуудахгүй, дүрэм бүрийн эх сурвалжийг кодын эхэнд бичсэн. / The crop section no longer flies to the fields on entry; "Add a field" in the side panel offers the three ways to add one; drawing on a phone hides the hazard bar, the right-hand buttons, the notice and the helper's bubbles, folds the date picker and shrinks the panel to a strip of one line and its buttons, all restored when the field is closed or cancelled; a small sprout helper explains the screen, advises and answers questions, and slides to a free spot whenever a window opens. Rule-based, no AI service; sources of each rule of thumb are listed at the top of `js/crop/helper_brain.js`.
* Өгөгдлийн хэлбэр, тооцооны алхам / Data format and pipeline: [docs/GEE_DATA_FORMAT.md](docs/GEE_DATA_FORMAT.md)
* Автомат шинэчлэлт асаах / Turn on the daily update: [docs/GEE_SETUP.md](docs/GEE_SETUP.md)

«Шороон шуурга» хэсэгт хоёр хураагддаг цонх байна: «Салхи ба тоосжилтийн загвар» (уурхайн тоосны тархалт, өдөр бүрийн тархалт) ба «Уурхайн тоосжилт ба ургамал» (ургамал бүрхүүлтэй бүсийн нүүрсний уурхайн орчимд навч дээр тогтсон тоосыг Sentinel-2 NDVI-аар салхины чигээр уншиж, ERA5-ийн ялгаралтын үеүдийн (борооны дараа хөрс хатаж, салхи ≥ 6 м/с болсон цагууд) салхины чигтэй тулгаж, тоосны ул мөрийн хүрээ, өртсөн өвөлжөө, хаваржааг тоолно; үе бүрийг тусад нь эсвэл бүгдийг нэгтгэж харна; Багануурт уурхайн тайлантай харьцуулна; [docs/METHODS.md](docs/METHODS.md)). / The dust tab holds two collapsible boxes: the wind and dust model (plume, day by day) and mine dust and vegetation (the dust settled on the plants around coal mines in grass cover, read from Sentinel-2 NDVI by wind sector and set against the ERA5 emission episodes, dry ground after rain with wind of 6 m/s or more, each pickable or all together; at Baganuur the result is set against the mine's reports).

Доорх хэсэг өмнөх хувилбарын (22 аймгийн төв) тайлбар бөгөөд уурхайн тоосны хэрэгсэлд хамаарна. / The text below describes the earlier 22-centre version and still applies to the mine dust tool.

| What is real satellite data | What is a model |
|---|---|
| NASA GIBS imagery: MODIS Terra / Aqua true colour, MODIS Deep Blue dust aerosol, VIIRS/MODIS fire detections, flood extent, Landsat + Sentinel-2 surface water and HLS 30 m; in the crop section, from zoom 10 on, the EOX Sentinel-2 cloudless 2024 mosaic at 10 m (CC BY-NC-SA 4.0, non-commercial use, attribution on the map) to draw fields on | Risk scores (Fire Weather Index, dust, flood) and the dust plume use weather and CAMS model data (Open-Meteo), not satellite pixels |

# Монгол орны гамшгийн эрсдэлийн хяналт · Mongolia hazard watch

Үер, түймэр, шороон шуурганы эрсдэлийг 21 аймаг + Улаанбаатарт нээлттэй өгөгдлөөр харуулдаг вэб. Газрын зураг дээр NASA-гийн хиймэл дагуулын (MODIS, VIIRS, Landsat/Sentinel-2 HLS, GPM IMERG) зураг, түүн дээр загварын прогнозод суурилсан **0–100 харьцангуй индекс** байна.
A web page showing flood, wildfire and dust-storm indices for 21 aimags and Ulaanbaatar from open data, over NASA satellite imagery. Scores are **relative 0–100 indices from model forecasts, not probabilities and not official warnings.**

* Арга зүй / Methods: [docs/METHODS.md](docs/METHODS.md)
* Эх сурвалж / Sources and verification status: [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md)
* Хязгаарлалт / Limits: [docs/LIMITATIONS.md](docs/LIMITATIONS.md)
* Цаашдын ажил / Roadmap (Sentinel-1 flood, fuel state, validation): [docs/ROADMAP.md](docs/ROADMAP.md)

## Нийтлэх алхам (кодын мэдлэг шаардахгүй)

1. GitHub дээр шинэ репо үүсгэж, энэ хавтасны бүх файлыг (`.github` хавтасыг оруулаад) оруулна.
2. Репо → **Settings → Pages → Source: GitHub Actions** гэж сонгоно.
3. **Actions** таб → **Build and deploy site** → **Run workflow**. Ойролцоогоор 2–3 минутын дараа сайт `https://<хэрэглэгч>.github.io/<репо>/` хаягаар нээгдэнэ. Дараа нь 3 цаг тутам өгөгдлөө өөрөө шинэчилнэ.
4. (Заавал биш) **Actions → Flood return levels → Run workflow**: голын урсацын 2/5/20 жилийн буцалтын түвшнийг тооцно (нэг удаа, дараа нь жилд нэг).
5. (Заавал биш) Үнэгүй NASA FIRMS түлхүүр аваад (`firms.modaps.eosdis.nasa.gov/api/map_key`) репо → Settings → Secrets and variables → Actions → `FIRMS_MAP_KEY` нэрээр хадгалбал газрын зураг дээр сүүлийн 3 хоногийн гал илрүүлэлт гарна.

### Vercel дээр (заавал биш)

`vercel.com/new` → энэ репог **Import** → тохиргоог өөрчлөхгүйгээр **Deploy**. `vercel.json` нь `scripts/vercel-build.sh`-ийг ажиллуулж, GitHub Pages-тэй ижил `_site` хавтсыг угсарна (Earth Engine өгөгдлийг `gee-data` салбараас татна). Vercel зөвхөн `main`-д push хийхэд дахин build хийдэг тул өгөгдөл Pages шиг 3 цаг тутам өөрөө шинэчлэгдэхгүй: шинэчлэхийн тулд Vercel → Deployments → **Redeploy**. Репогоос CLI-аар (`vercel deploy`) оруулж болохгүй: сайт ~210 MB, Hobby төлөвлөгөөний CLI хязгаар 100 MB.

### Утас, компьютерт апп болгон суулгах / Install as an app

Сайт PWA тул утас, компьютерт «San Satellite» нэртэй тусдаа апп болж суудаг; дүрс нь хар дээр, Монголын газрын зураг дээгүүр нисэх цагаан хиймэл дагуул.
The site is a PWA: it installs as an app named San Satellite on a phone or a laptop; its icon is a white satellite over a map of Mongolia, on black.

* **Android, Windows, macOS, Linux (Chrome, Edge, Samsung Internet):** цэс (☰) → **Апп болгон суулгах**, эсвэл хаягийн мөрний суулгах дүрс.
* **iPhone, iPad:** Safari → **Хуваалцах** → **Нүүр дэлгэцэд нэмэх** (Add to Home Screen). Цэсний товч ч мөн энэ алхмыг харуулна.
* **Mac Safari 17+:** File → **Add to Dock**.

Файлууд: `manifest.webmanifest`, `sw.js` (сүлжээ эхэлж, хуулбар нь зөвхөн сүлжээгүй үед; `data/` хадгалахгүй), `js/install.js`, `icons/`. Дүрсийг өөрчилбөл `node scripts/build-icons.mjs` ажиллуулж `icons/`-ийг commit хийнэ.

## Шалгасан байдал / Verification status

* Open-Meteo өгөгдлийн татаж авалт GitHub Actions дээр бодитоор ажилласан (22/22 цэг).
* NASA GIBS давхаргын нэр, тайлын төрлийг GIBS-ийн өөрийн GetCapabilities-аас уншиж баталгаажуулсан ([docs/DATA_SOURCES.md](docs/DATA_SOURCES.md)).
* Эрсдэлийн онооны босго утгууд калибрлагдаагүй ([docs/LIMITATIONS.md](docs/LIMITATIONS.md)).

## Local run / development

```bash
npm test                 # 32 unit tests (Fire Weather Index vs published values, risk scoring, stress cases)
node scripts/build-latest.mjs        # needs internet; writes data/latest.json
python3 -m http.server 8080          # then open http://localhost:8080
```

Pure static site (ES modules, no build step). The browser reads `data/latest.json` if it is less than 6 h old, otherwise computes live from Open-Meteo and caches for 90 minutes. Open the site through a web server or GitHub Pages; opening `index.html` as a file does not work because of ES modules.

Third-party code: Leaflet 1.9.4 (BSD-2, `vendor/leaflet`). Mongolia outline: outer edge of the geoBoundaries aimags (CC BY 3.0 IGO); Natural Earth (public domain) until 2026-11-10. Imagery: NASA GIBS/ESDIS. Base maps: © OpenStreetMap contributors (ODbL); OpenTopoMap (CC-BY-SA); Sentinel-2 cloudless 2024 by EOX IT Services GmbH (CC BY-NC-SA 4.0, non-commercial; contains modified Copernicus Sentinel data) / Үндсэн газрын зураг: OpenStreetMap, OpenTopoMap, EOX Sentinel-2 cloudless. Weather: Open-Meteo.com (CC BY 4.0), contains modified Copernicus Atmosphere Monitoring Service information.
