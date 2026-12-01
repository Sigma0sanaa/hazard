# Free satellite imagery cadence/sharpness for a Mongolian crop field (2026) and farmer-app UX patterns

Notes compiled 2026-12-01. Method note: several primary hosts (sentinels.copernicus.eu, www.earthdata.nasa.gov, eos.com, stac.dataspace.copernicus.eu) were **blocked by this session's network policy**, so claims from those sites come from search-engine excerpts of the pages (URLs given), not full-page reads. To make up for this, I queried the **live Microsoft Planetary Computer (MPC) STAC API** (`https://planetarycomputer.microsoft.com/api/stac/v1/search`) directly on 2026-12-01 07:11 UTC. The acquisition counts below are my own measurements from that API. They are labelled "[MPC query, 2026-12-01]".

Test points (lon, lat): Selenge/Shaamar cropland (106.15, 49.95); Darkhan cropland (105.95, 49.45); Töv/Bornuur (106.30, 48.50); Bulgan/Orkhon valley (103.60, 49.10).

---

## Q1. Constellation status 2025–2026 (Sentinel-2, Sentinel-1, Landsat, HLS) and resulting revisit at ~48–50°N; MPC latency and status

### Takeaway
In 2025–2026 three Sentinel-2 satellites are flying. 2C replaced 2A as the operational unit on 21 Jan 2025. 2B stays operational. 2A runs an "extended campaign" from 13 Mar 2025, now prolonged to end-2026. Sentinel-2D is not expected before ~2028. MPC is still serving data on 2026-12-01. At northern-Mongolian cropland it indexes about 13–15 Sentinel-2 acquisition dates per month where orbits overlap, or about 6–9 per month elsewhere. Imagery is 10 m. The newest scene appeared within about 27 h of sensing.

### Cited Findings
**Sentinel-2**
- Sentinel-2C replaced Sentinel-2A in operation on 21 January 2025. Sentinel-2D will succeed Sentinel-2B. — [CDSE news (search excerpt)](https://dataspace.copernicus.eu/news/2025-2-28-sentinel-2a-extended-campaign-starting-march-13-2025) (2025-02-28)
- The Sentinel-2A extended campaign started 13 March 2025, initially for one year. 2A is placed 36° from 2B, so the two acquire neighbouring relative orbits about 10 minutes apart, creating "virtual" extra coverage. The benefit is described as mainly over **Europe and tropical Africa/South America**. — [ESA/Copernicus: S2A extended campaign starting March 13 2025](https://sentinels.copernicus.eu/-/sentinel-2a-extended-campaign-starting-march-13-2025); [CDSE news](https://dataspace.copernicus.eu/news/2025-2-28-sentinel-2a-extended-campaign-starting-march-13-2025) (2025-02-28)
- The campaign was later "prolonged until the end of 2026". The notice is dated about May 2026 per the search listing. — [ESA: S2A extension campaign prolonged until end of 2026](https://sentinels.copernicus.eu/-/sentinel-2a-extension-campaign-prolonged-until-the-end-of-2026); [CDSE node 3911](https://dataspace.copernicus.eu/node/3911)
- Baseline two-satellite revisit is 5 days at the Equator. Swath overlap from adjacent orbits raises the revisit at higher latitudes. — [SentiWiki S2 Mission](https://sentiwiki.copernicus.eu/web/s2-mission)
- **Measured: 2A does image Mongolia during the campaign.** Platforms in MPC sentinel-2-l2a, May–Sept, Selenge point: 2025 had 2C 31, 2B 26, 2A 12 dates; 2026 had 2C 28, 2B 28, 2A 10. In 2024 there were 2A 27 and 2B 30. Bulgan 2026: 2A 8, 2B 15, 2C 12. — [MPC query, 2026-12-01]
- Sentinel-2D is planned for **2028** on Vega-C, per Wikipedia and WMO OSCAR. A Belgian (BELSPO) page still lists 2025, which looks stale. I did not reach an official ESA date. — [Wikipedia Sentinel-2D](https://en.wikipedia.org/wiki/Sentinel-2D); [WMO OSCAR](https://space.oscar.wmo.int/satellites/view/sentinel_2d); conflicting: [BELSPO](https://eo.belspo.be/en/copernicus-sentinel-2)

**Measured Sentinel-2 L2A acquisition dates per month (May–Sep), MPC, deduplicated by day, excluding mostly-nodata tile edges** [MPC query, 2026-12-01]:

| Point | 2024 (2A+2B) | 2025 (2A+2B+2C) | 2026 (2A+2B+2C) |
|---|---|---|---|
| Selenge/Shaamar | 57 dates (~12/mo) | 69 (~14/mo) | 66 (~13/mo) |
| Darkhan | 57 (~12/mo) | 69 (~14/mo) | 66 (~13/mo) |
| Töv/Bornuur | 29 (~6/mo) | 39 (~8/mo) | 36 (~7/mo) |
| Bulgan/Orkhon | 28 (~6/mo) | 37 (~7/mo) | 35 (~7/mo) |

The Selenge and Darkhan points lie in an overlap of adjacent orbit swaths, so they get about 2× the dates. Töv and Bulgan show the nominal cadence. Adding 2A in 2025–26 gave about +20–35% more dates than 2024.

**Sentinel-1 (SAR)**
- Sentinel-1D launched 4 Nov 2025 on Ariane 6. — [ESA multimedia](https://www.esa.int/ESA_Multimedia/Images/2025/11/Sentinel-1D_takes_to_the_skies_aboard_Ariane_6); [NASASpaceflight](https://www.nasaspaceflight.com/2025/11/sentinel-1d-launch/) (2025-11)
- Sentinel-1D user data opened from 17 April 2026. — [CDSE: S1D user data opening](https://dataspace.copernicus.eu/node/3176)
- The nominal 6-day interferometric repeat with S1C + S1D was re-established as of 24 June 2026. S1A is being phased out. — [CDSE: S1C/D final orbital configuration achieved](https://dataspace.copernicus.eu/node/4010); [CDSE: S1 orbital reconfiguration dates](https://dataspace.copernicus.eu/node/3949)
- **Measured: S1 coverage over Mongolian cropland is sparse.** sentinel-1-grd dates in May–Sep 2026 were 15 at Selenge (S1C 12, S1D 3), 27 at Töv (21/6) and 14 at Bulgan (11/3). The latest Selenge item on 2026-12-01 was from 2026-11-17, at 12-day steps through autumn. — [MPC query, 2026-12-01]

**Landsat 8/9 and HLS**
- HLS v2.0 global median revisit was about 1.6 days in 2022 (L8, L9, S2A, S2B). A later Earthdata page reports about 1.4 days in 2025 with five satellites. Standard HLS latency to users is about 2–3 days. A 6-hour low-latency HLS product was "anticipated by end of 2025". I could not confirm it has been released. — [NASA Earthdata HLS (search excerpt)](https://www.earthdata.nasa.gov/data/projects/hls); [NASA Science: What's next for HLS](https://science.nasa.gov/missions/landsat/whats-next-for-hls/); [USGS pub: HLS v2.0](https://pubs.usgs.gov/publication/70266349)
- HLS is 30 m (S30 from Sentinel-2, L30 from Landsat). MPC hosts `hls2-s30` and `hls2-l30`. — [MPC query, 2026-12-01: collection list]
- **Measured May–Sep 2026 dates**: at Selenge, hls2-s30 46 (vs 66 in native S2 L2A, so HLS misses some S2 dates), hls2-l30 15, landsat-c2-l2 18. At Töv, hls2-s30 29, hls2-l30 30, landsat-c2-l2 36. At Bulgan, hls2-s30 30, hls2-l30 31, landsat-c2-l2 38. — [MPC query, 2026-12-01]

**MPC status and latency**
- MPC's public STAC API answered all queries on 2026-12-01. It lists 138 collections, including sentinel-2-l2a, landsat-c2-l2, hls2-s30/l30, sentinel-1-grd/rtc and MODIS. The Planetary Computer *Hub* (JupyterHub) was retired 6 June 2024. "Planetary Computer Pro" is a separate paid Azure enterprise product for private data, priced on usage. — [MPC query, 2026-12-01]; [GitHub discussion #347: Retiring the Hub](https://github.com/microsoft/PlanetaryComputer/discussions/347); [Azure blog: Planetary Computer Pro](https://azure.microsoft.com/en-us/blog/microsoft-planetary-computer-pro-unlocking-ai-powered-geospatial-insights-for-enterprises-across-industries/)
- Observed latency: the newest Selenge S2 item (sensed 2026-11-30 04:11 UTC, S2B) was already on MPC at 2026-12-01 07:11 UTC, so **≤ about 27 h** for that item. MPC S2 items carry no `created` timestamp, so I could not compute a distribution. — [MPC query, 2026-12-01]
- Landsat C2 L2 items on MPC carry `created`. The recent Selenge items show 4–20 days between acquisition and MPC creation (e.g. sensed 11-15, created 11-19; sensed 11-07, created 11-27). HLS L30 for 11-23 was already present while landsat-c2-l2 had nothing newer than 11-15. — [MPC query, 2026-12-01]
- A user report on the MPC GitHub gives "2–4 days" typical latency for S2 L2A. This is anecdotal. — [MPC GitHub discussion 475 mirror (search excerpt)](https://ohotnik.duckdns.org/microsoft/PlanetaryComputer/discussions/475)
- Upstream, ESA reports 99% of S2 products on CDSE within 24 h of sensing and 98% within 12 h. CDSE STAC metadata states timeliness PT24H/NRT. Users have reported CDSE STAC lagging OData by more than 24 h, and an L2A gap in CDSE STAC from 2026-06-11. — [LPS25 ESA presentation](https://lps25.esa.int/lps25-presentations/presentations/2505/_2505.pdf) (June 2025); [CDSE STAC collection](https://stac.dataspace.copernicus.eu/v1/collections/sentinel-2-l2a); [CDSE forum: STAC latency](https://forum.dataspace.copernicus.eu/t/significant-ingestion-latency-between-cdse-browser-odata-and-stac-api-for-sentinel-2-24h-delay/4663); [CDSE forum: missing L2A since 2026-06-11](https://forum.dataspace.copernicus.eu/t/stac-catalogue-missing-sentinel-2-l2a-data-since-2026-06-11/5216)

### Inferences
- A browser app on MPC can usually show a Sentinel-2 scene within about 1–2 days of the overpass. A Landsat-based layer through landsat-c2-l2 can be 1–3 weeks stale, so hls2-l30 is the fresher Landsat path.
- Sentinel-1 is not a practical "every few days" cloud-proof substitute here: at best one image every 6–12 days, at 10–20 m, and harder to read for farmers.
- The 2A extension ends at end-2026 (unless extended again) and 2D does not come until about 2028. In 2027 the cadence may fall back to about 2024 levels (two satellites, roughly −20–35% dates).

### Gaps
- No official MPC latency SLA was found. I also found no official statement of MPC's long-term commitment to the free public data API in 2026, though it works.
- Whether the HLS 6-h low-latency product went live (Earthdata blocked).
- The official 2026 ESA text for whether the S2A campaign continues into 2027.

---

## Q2. Summer cloud frequency over Mongolian cropland: expected clear Sentinel-2 views per month

### Takeaway
Using **scene-level** cloud cover (eo:cloud_cover), only about **1–4 near-clear (<10%) Sentinel-2 dates per month** occurred in May–Sep 2024–2026 at the four cropland points. July is the worst month and was often 0–1. 2026 was cloudier than 2024–25. Field-level clear views are likely somewhat higher, because the metric is computed over a whole 110×110 km tile.

### Cited Findings
- Measured monthly counts (all dates / scene cc<10% / cc<30%), Sentinel-2 L2A on MPC [MPC query, 2026-12-01]:
  - Selenge 2025: May 15/5/7, Jun 13/3/3, Jul 14/3/3, Aug 14/3/4, Sep 13/3/4. Season: 17 dates <10%, 21 dates <30%.
  - Selenge 2026: May 13/2/3, Jun 12/2/2, **Jul 14/0/2**, Aug 14/1/4, Sep 13/2/4. Season: 7 <10%, 15 <30%.
  - Selenge 2024: 14 <10%, 28 <30% (Jul 12/0/6).
  - Darkhan 2025: 13 <10%, 22 <30%. Darkhan 2026: 10 <10%, 17 <30%.
  - Töv/Bornuur 2025: 7 <10%, 16 <30%. Töv 2026: 6 <10%, 13 <30% (Aug 7/0/1).
  - Bulgan 2025: 9 <10%, 16 <30%. Bulgan 2026: 6 <10% and 6 <30%, with **Jun and Jul 2026 having 0 dates <30%**.
- Wilson & Jetz (2016) built a ~1 km global monthly MODIS cloud-frequency climatology from 15 years of twice-daily images. It is available at earthenv.org/cloud. I did not extract Mongolia-specific values. — [Wilson & Jetz 2016, PLoS Biol (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4816575)
- Northern-Mongolia crop-classification work combines Sentinel-1 with Sentinel-2 because of cloud occlusion. About 80% of cultivated land there is rain-fed. — [Remote Sensing 2022, 14(8):1830](https://www.mdpi.com/2072-4292/14/8/1830)
- Selenge/Darkhan cropland monitoring with Sentinel-2 (304,000 ha in 17 Selenge soums) has been done operationally. — [ISPRS Archives 2023](https://isprs-archives.copernicus.org/articles/XLVIII-1-W2-2023/451/2023/)

### Inferences
- Realistic expectation for a farmer: **about 2–4 usable Sentinel-2 looks per month in May–Jun and Aug–Sep, and sometimes 0–1 in July** (the rainy-season peak). At 10-day-to-monthly gaps, an app must show "last clear image: N days ago" and fall back to partially clouded scenes with field-level cloud masking (SCL band).
- Field-level clear fractions should be computed per field (SCL classes 4/5 within the polygon), not filtered by tile eo:cloud_cover. A tile filter of <10% would throw away many usable views.
- Adding HLS L30 (Landsat) adds about 1–3 more chances per month at 30 m, with Landsat latency caveats.

### Gaps
- No published field-level clear-sky statistics for Mongolian cropland. The numbers above are scene-level and cover only four points over three seasons.
- Wilson & Jetz monthly values for Selenge/Töv/Bulgan were not extracted.

---

## Q3. Free higher resolution and commercial options and cost

### Takeaway
There is **no free 3–5 m daily coverage for Mongolia**. NICFI Planet basemaps were tropics-only and the program ended for Planet mosaics in early 2025. Free browser imagery is therefore capped at Sentinel-2's 10 m (RGB/NIR; 20 m red-edge/SWIR). Commercial PlanetScope (3 m, near-daily) and very-high-resolution (VHR) 30–50 cm imagery are available through resellers on a per-km² basis with minimum orders. Prices I found are indicative, partly dated, and conflicting.

### Cited Findings
- Planet mosaics left the NICFI program from 24 Jan 2025 (contract end), with temporary access extension. Global Forest Watch says Planet imagery has not been available on GFW since 1 Apr 2025. Planet's successor is the "Tropical Forest Observatory" via Planet Insights Platform. — [Planet community](https://community.planet.com/tropical-basemaps-85/nicfi-satellite-data-program-prolongs-public-access-to-high-resolution-rainforest-satellite-images-6020); [GFW blog](https://www.globalforestwatch.org/blog/data-and-tools/planet-imagery-changes-gfw); [Planet Pulse: Tropical Forest Observatory](https://www.planet.com/pulse/tropical-forest-observatory-for-reducing-and-reversing-tropical-deforestation/)
- NICFI basemaps were organised as Africa, Americas and Asia *tropical* regions only. Mongolia was never included. Earth Engine catalog pages give conflicting archive end dates (2025-07 vs 2025-12). — [GEE NICFI Asia](https://developers.google.com/earth-engine/datasets/catalog/projects_planet-nicfi_assets_basemaps_asia); [GEE NICFI Africa](https://developers.google.com/earth-engine/datasets/catalog/projects_planet-nicfi_assets_basemaps_africa)
- SkyWatch EarthCache is pay-as-you-go with no annual minimum. A third-party profile lists archive pricing "from $2.50/km² (min AOI 5 km²)" and 50 cm tasking at "$12/km² (min AOI ~25 km²)". The profile itself says rates need re-verification. A SkyWatch help page gives an older VHR archive figure of $20/km². Small AOIs are billed at the minimum (a 2 km² VHR archive order is charged as 5 km²). — [SkyWatch pricing](https://skywatch.com/pricing); [apis.io SkyWatch plans](https://apis.io/plans/skywatch/skywatch-plans-pricing/); [SkyWatch help: AOI size & cost](https://intercom.help/skywatch-ab92e82e1a0a/en/articles/9151497-aoi-size-and-cost-requirements). **Conflict:** $2.50 vs $20/km² for archive, depending on tier, source and date.
- PlanetScope 3 m archive was quoted by reseller Apollo Mapping at $1.80/km² with a **250 km² minimum** (2022, dated). — [Apollo Mapping blog](https://apollomapping.com/blog/a-huge-archive-3-m-planetscope-satellite-imagery-with-a-250-sq-km-minimum-order-3)
- EOSDA Crop Monitoring "Professional" on AWS Marketplace: $6,850 for 10,000 ha, $13,500 for 20,000 ha, $26,600 for 30,000 ha (about $0.66–0.69/ha/yr; undated listing). Another bundle is 3,000 ha of monitoring plus 10,000 ha of crop classification for $12,000 per 12 months. Vendor pricing is otherwise "on request". — [AWS Marketplace EOSDA](https://aws.amazon.com/marketplace/pp/prodview-s2okmealyzbz6); [G2 EOSDA pricing](https://g2.com/products/eosda-crop-monitoring/pricing)
- xarvio uses Planet imagery (commercial partnership), which shows that higher-cadence commercial imagery enters farmer apps through vendor bundling. — [Planet Pulse: Planet powering xarvio](https://www.planet.com/pulse/how-planet-is-powering-xarvios-ambition-to-support-growers-in-optimizing-crop-production-globally/)

### Inferences
- For a single Mongolian field (typically 50–500 ha, i.e. 0.5–5 km²), commercial VHR is feasible only as an occasional paid archive snapshot, at roughly tens to low hundreds of USD per image after minimums. PlanetScope's 250 km² minimum (via that reseller) makes it impractical for one farmer.
- Sentinel-2 "super-resolution" (e.g. to 2.5–5 m) produces hallucinated detail. It should be labelled as an enhanced visualisation, not a measurement.

### Gaps
- No current (2026) official Planet price list for small users was found. planet.com/pricing excerpts were garbled.
- I did not research specific super-resolution validation papers, so this caveat rests on general knowledge and is unsourced here.
- I found no source on free Chinese (Gaofen) or Mongolian national high-resolution data access for farmers.

---

## Q4. Farmer-facing app UX patterns (field adding, multiple fields, index display, clouds, alerts)

### Takeaway
The dominant pattern among leading apps (OneSoil, EOSDA, xarvio, Farmers Edge) is: **auto-detected field boundaries to tap, with manual draw/upload as fallback; a per-field NDVI image refreshed on each new Sentinel-2 pass; cloudy dates skipped; and push or email notifications on abnormal vegetation change.** Zones and prescriptions are usually paid tiers.

### Cited Findings
- **OneSoil**: the free app "finds and adds fields in seconds" using auto-detected boundaries, so there is "no need to walk or drive around fields". Manual drawing is available via "+ Add fields → Draw fields". NDVI comes from Sentinel-2 and "changes every 3–5 days, except on cloudy days". The free tier includes adding/monitoring fields, latest satellite images, notes and weather. Productivity zones and boundary export appear to be Pro (sources conflict: the help centre says Pro, the app-store listing implies the web version). — [OneSoil help: Adding fields](https://help.onesoil.ai/en/articles/6998993-adding-fields); [Future Farming review](https://futurefarming.com/smart-farming/tools-data/onesoil-a-handy-free-fieldmap-and-scouting-app); [OneSoil help: web vs mobile](https://help.onesoil.ai/en/articles/5237584-how-the-onesoil-web-and-mobile-apps-differ); [App Store listing](https://apps.apple.com/app/id1458134040); [FAO Agritech Observatory: OneSoil Scouting](https://agritechobservatory.review.fao.org/es/onesoil-scouting)
- **EOSDA Crop Monitoring**: "early alerts for any abnormal vegetation changes". Its notification manager covers index increases as well as declines. Other features are a field leaderboard (ranking fields) and a field activity log. Plans are Essential and Professional. — [EOSDA blog: field change monitoring notifications](https://eos.com/blog/field-change-monitoring-with-regular-notifications-taking-care-of-users/); [EOSDA satellite monitoring](https://eos.com/products/crop-monitoring/key-functions/satellite-monitoring); [EOSDA field leaderboard](https://eos.com/eos-crop-monitoring/key-functions/field-leaderboard/); [EOSDA user guide: account & pricing](https://eos.com/user-guide/crop-monitoring/account-and-pricing/)
- **xarvio FIELD MANAGER (BASF)**: "early risk alerts" and recommendations driven by agronomic models and satellite imaging, for application timing. — [xarvio FIELD MANAGER](https://www.xarvio.com/us/en/products/field-manager.html)
- **Farmers Edge**: algorithms "automatically trigger a notification outlining positive or negative vegetative changes", delivered to the grower by email. — [Farmers Weekly](https://www.fwi.co.uk/machinery/technology/new-imagery-tool-alerts-farmers-to-crop-changes)

### Inferences
- For Mongolia, an auto-boundary tap plus "stand in the field" geolocation would be the lowest-friction way to add a field. A field list with the last clear date and a trend sparkline per field covers multiple fields. A per-field relative NDVI colour scale shows within-field variation, but should come with an absolute-scale toggle and a "change since last clear image" map. Cloud handling should be explicit: skip or grey out cloudy dates and show the age of the last clear image.

### Gaps
- Cropwise Imagery, Digifarm, Sentinel Hub EO Browser, GEOGLAM Crop Monitor and FAO ASIS UX were **not researched in detail** within the tool budget. No evidence was found on which apps Mongolian large grain farms or smallholders actually use.
- I found no independent adoption or usage studies comparing these apps.

---

## Q5. Browser geolocation accuracy on phones in rural areas

### Takeaway
Under open sky, a phone's GNSS typically gives about **1–5 m** horizontal accuracy. That is ample for identifying which field (hundreds of metres across) a farmer is standing in, provided the browser gets a GNSS fix. I found no study measuring the browser Geolocation API itself.

### Cited Findings
- Median horizontal accuracy of inbuilt phone GNSS was 0.9–3.4 m under open sky in a 2025 ecology field trial. — [Osborne et al., MMU e-space](https://e-space.mmu.ac.uk/638413)
- A Pixel 5 test found <0.5 m error in open sky and about 1.5 m under canopy (dual-frequency, specialised processing). — [Inside GNSS](https://insidegnss.com/what-are-the-actual-performances-of-gnss-positioning-using-smartphone-technology/)
- DXOMARK found all phones "performed well in open skies". — [DXOMARK GPS test](https://www.dxomark.com/gps-on-your-smartphone-why-youre-not-always-there-when-it-says-youre-there/)
- A 2026 study in urban and semi-rural degraded conditions reported errors of 28–48 m for some phones (S22 41.7 m, S24 28.8 m, P10 47.9 m). — [arXiv 2603.26706](https://arxiv.org/html/2603.26706v1)
- A typical GPS receiver achieves 1–5 m (secondary summary, 2014). — [ca1.uscourts.gov PDF](https://www.ca1.uscourts.gov/sites/ca1/files/citations/how-accurate-is-the-gps.pdf)

### Inferences
- In rural Mongolia there are few Wi-Fi access points and sparse cell towers, so network-only location (Wi-Fi/cell) would be coarse (likely hundreds of m to km). The app should call `getCurrentPosition` with `enableHighAccuracy: true`, wait for `coords.accuracy` to drop below about 20–30 m, and show the accuracy circle. At the edge between two fields, it should ask the user to confirm the field rather than choosing automatically.

### Gaps
- No source measured the W3C Geolocation API's reported `accuracy` against true error, or time-to-first-fix without cellular assistance (A-GPS) in remote areas. Network-location accuracy in rural Mongolia is my inference and is unsourced.
