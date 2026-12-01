# Soil type, texture and erosion class to farmer-facing information (Mongolian cropland soil map + Sentinel-1/-2 monitoring)

Research date: 2026-12-01. **Method caveat:** in this session WebFetch could not reach fao.org, researchgate.net, soil.copernicus.org, atmos.illinois.edu, dynsystem.com or montsame.mn (all failed DNS, so they are outside the session's allowed network). Findings below come from search-engine extracts of those pages, plus some standard reference values that are marked **[REF, not fetched]**: they come from well-known published tables with their canonical URL, but this session could not open the page to check them. The report writer should treat [REF, not fetched] numbers as "standard textbook values, verify before shipping". Two labels are used throughout:
- **[MN-measured]**: a value measured on Mongolian soils.
- **[generic]**: a pedotransfer or international default.

---

## (a) Lookup values: field capacity, wilting point, plant-available water by texture; humus content and depth of Mongolian cropland soils

### Takeaway
I found no published Mongolian table of field capacity (FC), wilting point (WP) and plant-available water (PAW) by texture class for kastanozems or chernozems. The tool should use the Saxton & Rawls (2006) class-average table as its default, with FAO-56 Table 19 ranges as plausibility bounds. It should label these values "generic estimate", and cap the effective rooting depth on kastanozems at the carbonate (Bk) horizon. Mongolian measured data that does exist covers humus (cropland humus has fallen 15–44%, and about 71% of cropland has <2.5% humus) and a few plot-level moisture reserves (for example 148 mm in 0–100 cm).

### Cited Findings

**Generic FC/WP/PAW tables [generic]**
- Saxton & Rawls (2006), class-average values (volumetric %, assuming 2.5% OM, no gravel, salinity or compaction) **[REF, not fetched; sandy loam and clay loam rows corroborated by a third-party table, see next bullet]** — [Saxton & Rawls 2006, SSSAJ 70:1569–1578, doi:10.2136/sssaj2005.0117](https://doi.org/10.2136/sssaj2005.0117):

  | USDA class | Sand % | Clay % | WP (1500 kPa) %v | FC (33 kPa) %v | Saturation %v | PAW %v | PAW mm per 1 m | Ksat mm/h |
  |---|---|---|---|---|---|---|---|---|
  | Sand | 88 | 5 | 5 | 10 | 46 | 5 | ~50 | 108 |
  | Loamy sand | 80 | 5 | 5 | 12 | 46 | 7 | ~70 | 97 |
  | Sandy loam | 65 | 10 | 8 | 18 | 45 | 10 | ~100 | 50 |
  | Loam | 40 | 20 | 14 | 28 | 46 | 14 | ~140 | 15.5 |
  | Silt loam | 20 | 15 | 11 | 31 | 48 | 20 | ~200 | 16 |
  | Sandy clay loam | 60 | 25 | 17 | 27 | 43 | 10 | ~100 | 11 |
  | Clay loam | 30 | 35 | 22 | 36 | 48 | 14 | ~140 | 4.3 |
  | Silty clay loam | 10 | 35 | 22 | 38 | 51 | 16 | ~160 | 5.7 |
  | Silty clay | 10 | 45 | 27 | 41 | 52 | 14 | ~140 | 3.7 |
  | Clay | 25 | 50 | 30 | 42 | 50 | 12 | ~120 | 1.1 |

- A Green-Ampt parameter table that cites Saxton & Rawls reproduces the sandy loam row as sand 65 / clay 10 / Ksat 50.3 / saturation 0.45 / **FC 0.18 / WP 0.08**, and the clay loam row as **FC 0.36 / WP 0.22**. Both match the table above — [NetSTORM Green-Ampt parameters](http://www.dynsystem.com/netstorm/docs/GreenAmptParameters.html)
- **Conflict:** the Minnesota Stormwater Manual also attributes its values to Saxton & Rawls, but gives sandy loam as FC 0.14 / WP 0.05, clay loam as FC 0.32 / WP 0.15, loam as FC 0.25–0.32 / WP 0.09–0.15, and clay as FC 0.32 / WP 0.20 — [MPCA Soil water storage properties](https://stormwater.pca.state.mn.us/index.php/Soil_water_storage_properties). **Which governs:** the original Saxton & Rawls class table (corroborated by the NetSTORM reproduction). The MPCA values are adapted for stormwater design, are lower, and would understate water-holding.
- FAO-56 Table 19, "typical soil water characteristics" (θFC, θWP and TAW in m³/m³; REW = readily evaporable water, mm) **[REF, not fetched]** — [Allen et al. 1998, FAO Irrigation & Drainage Paper 56, Ch. 7](https://www.fao.org/4/x0490e/x0490e0c.htm):

  | Class | θFC | θWP | θFC−θWP | REW mm |
  |---|---|---|---|---|
  | Sand | 0.07–0.17 | 0.02–0.07 | 0.05–0.11 | 2–7 |
  | Loamy sand | 0.11–0.19 | 0.03–0.10 | 0.06–0.12 | 4–8 |
  | Sandy loam | 0.18–0.28 | 0.06–0.16 | 0.11–0.15 | 6–10 |
  | Loam | 0.20–0.30 | 0.07–0.17 | 0.13–0.18 | 8–10 |
  | Silt loam | 0.22–0.36 | 0.09–0.21 | 0.13–0.19 | 9–11 |
  | Silt | 0.28–0.36 | 0.12–0.22 | 0.16–0.20 | 8–11 |
  | Silty clay loam | 0.30–0.37 | 0.17–0.24 | 0.13–0.18 | 8–11 |
  | Silty clay | 0.30–0.42 | 0.17–0.29 | 0.13–0.19 | 8–12 |
  | Clay | 0.32–0.40 | 0.20–0.24 | 0.12–0.20 | 8–12 |

  The search engine could not return Table 19 itself, and it said so: ["search did not return FAO-56 Table 19 itself"](https://www.fao.org/soils-portal/soil-survey/soil-properties/physical-properties/en/). The FAO Soils Portal confirms the definitions FC ≈ 1/3 bar suction and WP = 15 bar — [FAO Soils Portal, physical properties](https://www.fao.org/soils-portal/soil-survey/soil-properties/physical-properties/en/)
- A third, coarser source (Cornell) gives volumetric FC of about 15–25% for sandy soils, 35–45% for loams and 45–55% for clays — [Cornell NRCCA, soil hydrology](https://nrcca.cals.cornell.edu/soil/CA2/CA0212.1-3.php). These values are higher than both S&R and FAO-56 for loams and clays. **Do not use them as defaults.**
- Saxton & Rawls estimates have been tested against measured data in other regions (for example Cap Bon, Tunisia), and performance varies by region — [Performance of Saxton & Rawls PTFs, N. Tunisia](https://www.researchgate.net/publication/316482775_Performance_of_Saxton_and_Rawls_Pedotransfer_Functions_for_Estimating_Soil_Water_Properties_in_the_Cap_Bon_Region-Northern_Tunisia). I found no validation of these pedotransfer functions on Mongolian soils.

**Mongolian soil physical and humus properties [MN-measured / MN literature]**
- Mongolian cropland humus has declined by **15–44%** after about 60 years of intensive cultivation. About **71% of cropland soil has <2.5% humus** — [Enkhtuya B., "Status of black soils… in Mongolia", FAO INBS/IRIBS](https://www.fao.org/fileadmin/user_upload/GSP/INBS/1st_IRIBS_meeting/9_Mongolia_IRIBS_Mongolia_Enkhtuya_B.pdf); [same author, slides](https://www.slideshare.net/slideshow/black-soils-of-mongolia-enkhtuya-bazarradnaa/113916468)
- The same Mongolian black-soil material gives organic matter of about **3–6% for kastanozems** and **8–12% for the high-humus chernozem category**. These are organic matter/humus percentages for virgin or typical profiles, not for cropland — [Enkhtuya, FAO IRIBS](https://www.fao.org/fileadmin/user_upload/GSP/INBS/1st_IRIBS_meeting/9_Mongolia_IRIBS_Mongolia_Enkhtuya_B.pdf)
- The same source says **most cultivated land in Mongolia is kastanozem** — [Enkhtuya slides](https://www.slideshare.net/slideshow/black-soils-of-mongolia-enkhtuya-bazarradnaa/113916468)
- A separate report gives humus loss on erosion-exposed cropland of **29.3–48.7%** — [ADRC Country Report, Mongolia](https://www.adrc.asia/countryreport/MNG/MNGeng98/index.pdf). This is consistent in direction with Enkhtuya's 15–44%. The ranges overlap but differ at the upper end. Enkhtuya is the newer, specialist source and governs for "cultivated land in general"; ADRC's figure applies to eroded land specifically.
- Mongolian kastanozem profile (after Ufimtsova 1984): humus-accumulative **A horizon 35–40 cm**, transition B 10–40 cm, carbonate horizon Bk/BCca at about 1–2 m — [Enkhtuya slides](https://www.slideshare.net/slideshow/black-soils-of-mongolia-enkhtuya-bazarradnaa/113916468)
  - **Conflict:** the FAO world-soils lecture notes give the kastanozem humus horizon as 15–30 cm. They also say kastanozems are shallower and browner than chernozems, with total pore volume of 40–55% and lower moisture storage capacity in lighter kastanozems — [FAO Lecture Notes on Major Soils of the World, Kastanozems](https://www.fao.org/4/y1899e/y1899e11.htm). **Which governs:** for Mongolia, the Mongolian/Soviet profile description (35–40 cm, typical virgin dark kastanozem) governs. The 15–30 cm figure is a global generalisation. Eroded cropland can be thinner than either.
- Mongolian kastanozems are often Calcic or Calcic Hyposodic Kastanozems. The **CaCO₃ accumulation horizons have high bulk density and low hydraulic conductivity** — per a search extract of [Batkhishig O., "Soils of Mongolia", Soil Science Society of Mongolia, FAO GSP 2015](https://www.fao.org/fileadmin/user_upload/GSP/docs/asia_2015/Mongolia_2015a.pdf) and [Soil Diversity in Mongolia](https://researchgate.net/publication/285779079_Soil_Diversity_in_Mongolia). The extract did not let me confirm which of the two sources holds this statement.
- "Periodic lack of soil moisture" is named as the main obstacle to high yields on these soils — [Soil Diversity in Mongolia](https://researchgate.net/publication/285779079_Soil_Diversity_in_Mongolia). A field-capacity figure of 33% in that literature refers to chernozem, **not kastanozem**, so it should not be reused for kastanozems — same source (per search extract).
- Mountain kastanozem profiles in the Altai can reach **up to 10.3% humus** with a shallow 15–20 cm humus horizon. These are not cropland and not representative — [Altai Mountain Soils of Mongolia](https://koreascience.kr/article/JAKO200713742750602.pdf)

**Mongolian measured moisture reserves [MN-measured]**
- A Mongolian Journal of Agricultural Sciences study measured **148.4 mm** of moisture in 0–100 cm on a mulched field, **8.6 mm** more than on the unmulched field. This is one experiment, not a norm — [MJAS article 591](https://mongoliajol.info/index.php/MJAS/article/download/591/571)
- Mongolian agrometeorology reports **"ашигтай чийгийн нөөц"** (productive or plant-available moisture reserve) in the **0–20 cm and 0–50 cm** layers, separately for fallow (уринш) and stubble (гуурс) fields. Measurements are taken before freeze-up in autumn and at thaw in early May. In autumn 2026, most Selenge soums were rated "sufficient" or "medium" — [Montsame, Selenge soil-moisture reserve assessment](https://montsame.mn/mn/article/8ZpLLUULbZEXeREHYh2m_). In early May 2024 the 0–20 and 0–50 cm reserves on wheat and fallow fields were "insufficient" — [Тариалангийн зарим нутагт хөрсний чийг хангалтгүй](https://cmsg.mongolcontent.mn/r/mw90o); [mirror](https://rc.quant.cloud/i/311666)
- In wet years rain penetrates 50–60 cm, and in some years to 100 cm (Khövsgöl cropland) — [MOFALI fodder site, Хөвсгөл аймаг](http://fodder.mofa.gov.mn/2021/09/27/%D1%85%D3%A9%D0%B2%D1%81%D0%B3%D3%A9%D0%BB-%D0%B0%D0%B9%D0%BC%D0%B0%D0%B3/)
- NAMEM (Ус цаг уур, орчны мэдээллийн нэгдсэн сан) is the official holder of agromet soil-moisture data — [tsag-agaar.gov.mn](http://w.tsag-agaar.gov.mn/pages/%D1%83%D1%81-%D1%86%D0%B0%D0%B3-%D1%83%D1%83%D1%80-%D0%BE%D1%80%D1%87%D0%BD%D1%8B-%D0%BC%D1%8D%D0%B4%D1%8D%D1%8D%D0%BB%D0%BB%D0%B8%D0%B9%D0%BD-%D0%BD%D1%8D%D0%B3%D0%B4%D1%81%D1%8D%D0%BD-%D1%81%D0%B0%D0%BD)
- The Mongolian soil-assessment body CASSS publishes field-capacity tables that vary by mechanical composition. Their exact values could not be extracted — [CASSS Хөрсний талбайн үнэлгээ](https://www.casss.mn/%D1%85%D3%A9%D1%80%D1%81-%D1%88%D0%B8%D0%BD%D0%B6%D0%BB%D1%8D%D1%85%D2%AF%D0%B9/%D1%85%D3%A9%D1%80%D1%81%D0%BD%D0%B8%D0%B9-%D2%AF%D0%BD%D1%8D%D0%BB%D0%B3%D1%8D%D1%8D/%D1%82%D0%B0%D0%BB%D0%B1%D0%B0%D0%B9%D0%BD-%D2%AF%D0%BD%D1%8D%D0%BB%D0%B3%D1%8D%D1%8D/)

### Inferences
- **The Mongolian texture classes are not USDA classes.** The map's "sand, sandy loam, light/medium/heavy loam, clay" follow the Soviet Kachinsky scheme, which is based on % "physical clay" (<0.01 mm). It does not use the USDA sand/silt/clay triangle. A rough crosswalk for a lookup table:
  - sand → USDA sand/loamy sand
  - sandy loam (супесь) → loamy sand/sandy loam
  - light loam → sandy loam/loam
  - medium loam → loam/silt loam/clay loam
  - heavy loam → clay loam/silty clay loam
  - clay → (silty) clay

  The crosswalk is uncertain because Kachinsky "physical clay" includes fine silt. See Gaps.
- **Suggested default PAW lookup** (generic, from S&R; label it as an estimate). The first figure is per 1 m; the second is the effective value for a 0–60 cm spring-wheat root zone on a kastanozem limited by the carbonate horizon.

  | Mongolian class | PAW per 1 m | PAW in 0–60 cm |
  |---|---|---|
  | sand | ~50–70 mm | ~30–40 mm |
  | sandy loam | ~70–100 mm | ~45–60 mm |
  | light loam | ~100–140 mm | ~60–85 mm |
  | medium loam | ~140–160 mm | ~85–95 mm |
  | heavy loam | ~140–160 mm | ~85–95 mm |
  | clay | ~120–140 mm | ~70–85 mm |

  Adjustments:
  - Raise by roughly 10–20% for chernozem or meadow soils with high humus.
  - Lower for eroded phases, where the humus horizon is truncated and OM is lower.

  The single Mongolian plot value (148 mm stored in 0–100 cm on a mulched loamy field) is consistent with these magnitudes. A tool should cite NAMEM's 0–20/0–50 cm "productive moisture" categories as the locally recognised frame.
- Present humus to farmers as a ranked category, not a precise number: "typical virgin 3–6% → most cropland now <2.5%". Present depth as "humus layer typically 20–40 cm, thinner where eroded".

### Gaps
- I found no Mongolian-measured FC/WP/PAW table by soil subtype and texture (Dorjgotov's "Монгол орны хөрс" and Physical Geography of Mongolia Table 8.2 were not retrievable). Chapter 8 of the Springer book *The Physical Geography of Mongolia* contains "genetic horizon thickness and humus content in loamy kastanozem", but only its table of contents surfaced — [Bookmatter](https://www.researchgate.net/publication/351449853_Bookmatter-The_Physical_Geography_of_Mongolia)
- Humus-horizon thickness and humus % by subtype were not retrievable. The intended rows are dark (хар хүрэн), typical (жинхэнэ хүрэн) and light (цайвар хүрэн) kastanozem, chernozem, alluvial meadow and meadow-bog. Light kastanozems are expected to be lower in humus and thinner, but I have no sourced numbers.
- The Kachinsky class thresholds and the Kachinsky→USDA crosswalk are standard Russian soil-science knowledge. I could not source them in this session; verify against a Mongolian or Russian textbook before using them in code.
- FAO-56 Table 19 and the Saxton–Rawls class table could not be opened directly (fao.org and the Illinois PDF host were blocked). Values are reproduced from the standard documents, and only partly corroborated.

---

## (b) How soil texture/type should change interpretation of Sentinel-1 relative soil moisture and Sentinel-2 indices

### Takeaway
Sentinel-1 change-detection soil moisture is a **relative wetness index (0–100%) for roughly the top 5 cm**. It is not water in the root zone. Soil texture does not enter the index itself, but it must be used to translate the index into "how much water the crop can use". The same 50% relative wetness means far less available water on sand than on loam. On bright, low-humus or eroded kastanozems, early-season NDVI is biased by soil background, so the tool should prefer SAVI/MSAVI when canopy cover is low.

### Cited Findings
- SAR change detection yields **relative wetness, not volumetric soil moisture**. Converting it to absolute values requires extra references, for example scaling between wilting point and saturation, or using porosity — per search extracts of [Bauer-Marschallinger et al. 2019, "Toward Global Soil Moisture Monitoring With Sentinel-1"](https://repositum.tuwien.at/bitstream/20.500.12708/919/2/Bauer-Marschallinger%20Bernhard%20-%202019%20-%20Toward%20Global%20Soil%20Moisture%20Monitoring...pdf), [DLR 2025, "Soil moisture retrieval from Sentinel-1: lessons learned after more than a decade in orbit"](https://elib.dlr.de/218781/1/1-s2.0-S0034425725005504-main.pdf) and [SMAP-anchored S1 change detection, Remote Sensing 2026](https://doi.org/10.3390/rs18122045)
- A typical per-date formula is relative SM = (σ⁰ − σ⁰_dry)/(σ⁰_wet − σ⁰_dry) × 100%. It needs dry and wet reference backscatter, ideally from a long time series — [Sentinel Hub soil-moisture custom script](https://custom-scripts.sentinel-hub.com/custom-scripts/sentinel-1/soil_moisture_estimation/); [Bauer-Marschallinger 2019](https://repositum.tuwien.at/bitstream/20.500.12708/919/2/Bauer-Marschallinger%20Bernhard%20-%202019%20-%20Toward%20Global%20Soil%20Moisture%20Monitoring...pdf)
- The method is "relatively robust to calibration uncertainties and does not require soil texture maps". It assumes roughness and vegetation change over weeks, while soil moisture changes over hours — [Bauer-Marschallinger 2019](https://repositum.tuwien.at/bitstream/20.500.12708/919/2/Bauer-Marschallinger%20Bernhard%20-%202019%20-%20Toward%20Global%20Soil%20Moisture%20Monitoring...pdf)
- Sentinel-1 is sensitive only to the **upper ~5 cm** of soil — [Gao et al. 2017, Synergetic use of S1 and S2 for 100 m soil moisture](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5621168/)
- In Mongolia, the agronomically used moisture layers are 0–20 cm and 0–50 cm, and rain penetrates only 50–60 cm even in wet years — [Montsame 2026](https://montsame.mn/mn/article/8ZpLLUULbZEXeREHYh2m_); [MOFALI Khövsgöl](http://fodder.mofa.gov.mn/2021/09/27/%D1%85%D3%A9%D0%B2%D1%81%D0%B3%D3%A9%D0%BB-%D0%B0%D0%B9%D0%BC%D0%B0%D0%B3/)
- Readily evaporable water (the water lost from the surface before evaporation slows) is only 2–7 mm in sand, against 8–12 mm in clay — [FAO-56 Table 19](https://www.fao.org/4/x0490e/x0490e0c.htm) **[REF, not fetched]**. A sandy surface therefore dries out (and the S1 signal drops) within a day or two of rain.
- A 2025 Mongolian study found **negative correlations (r = −0.13 to −0.43) between soil moisture and wheat yield in some cases**. It stresses that the timing of moisture matters more than its amount — [MJAS Vol.18 No.43 (2025)](https://www.mongoliajol.info/index.php/MJAS/article/download/3681/4226)
- Wheat growth in Mongolia has been monitored with Sentinel-1 and Sentinel-2 time series — [Monitoring wheat crop growth parameters using S1/S2 in Mongolia](https://www.researchgate.net/publication/343802268_MONITORING_WHEAT_CROP_GROWTH_PARAMETERS_USING_TIME_SERIES_SENTINEL-1_AND_SENTINEL-2_DATA_FOR_AGRICULTURAL_APPLICATION_IN_MONGOLIA); [ProQuest RS study](https://www.proquest.com/docview/2550284328). The ProQuest paper reports yields in "kg ha⁻¹" that are evidently unit errors, so treat it with caution.
- **Soil background and vegetation indices:**
  - Huete (1985, 1988) showed that soil brightness distorts partial-canopy indices, and introduced SAVI with L ≈ 0.5 — [Huete 1988 record](https://opus.lib.uts.edu.au/citation/handle/10453/13646); [SAVI overview](https://en.wikipedia.org/wiki/Soil-adjusted_vegetation_index)
  - MSAVI (Qi et al. 1994) replaces the constant L with a self-adjusting function, which further reduces soil influence — [Qi et al. 1994, AGRIS](https://agris.fao.org/search/en/records/65dfa3a24c5aef494fe3d922)
  - Soil influence persists up to roughly 60% canopy cover — [Thorp et al. 2004, USDA-ARS](https://ars.usda.gov/ARSUserFiles/57795/Thorp2004%20-%20hyperspectral%20vegetation%20indices.pdf)
  - For sparse vegetation, SAVI is less affected by surface soil moisture than NDVI — [Arizona/Niger savanna study](https://experts.arizona.edu/en/publications/radiative-transfer-in-shrub-savanna-sites-in-niger-preliminary-re-2/)
- Kastanozems are brown rather than black, with a lighter and shallower surface than chernozems — [FAO Lecture Notes, Kastanozems](https://www.fao.org/4/y1899e/y1899e11.htm). The surface brightens further where humus is lost (15–44% loss on Mongolian cropland) — [Enkhtuya, FAO IRIBS](https://www.fao.org/fileadmin/user_upload/GSP/INBS/1st_IRIBS_meeting/9_Mongolia_IRIBS_Mongolia_Enkhtuya_B.pdf)

### Inferences
- **Translating S1 relative wetness by texture.** A practical display is "estimated available water in the top layer ≈ relative wetness × (FC − WP) × depth", labelled as an estimate for the surface layer only. For 0–20 cm and 60% relative wetness:
  - sand (PAW about 5%v): ~6 mm
  - loam (about 14%v): ~17 mm

  The same colour on the map therefore means about three times less usable water on sand. Thresholds for "dry" should be stricter on sandy or sandy-loam polygons.
- **Do not present S1 surface moisture as root-zone moisture.** Pair it with NAMEM's 0–50 cm productive-moisture reports where available. On fallow fields, which store water for the next season, a dry surface can sit above a moist subsoil.
- **Rapid drying.** On sand and sandy loam, expect fast post-rain decline in S1 relative moisture, so frame it as "rain benefit short-lived". On heavy loam and clay, expect slower drying and possible surface crusting.
- **Alluvial meadow and meadow-bog soils** (floodplains, shallow groundwater). High relative wetness here may mean waterlogging, late sowing or trafficability limits rather than "good moisture". Flag "persistently >80–90% in May–June" as a possible waterlogging, cold-soil or delayed-sowing warning. Saturated soils and standing water also break the change-detection assumptions; standing water gives very low backscatter.
- **Early-season (May–June) canopy.** On light (цайвар) or eroded kastanozems and sandy textures, NDVI under sparse wheat will be depressed and noisy from bright soil, so use MSAVI (or SAVI) for emergence and stand assessment until canopy closes. Compare fields only within similar soil-brightness classes, or against each field's own history.
- **Summer-fallow fields.** Near-zero NDVI is expected; it is not a failure. Fallow S1 moisture reflects tillage roughness changes, so roughness changes after cultivation can produce false "wetting" or "drying" steps.

### Gaps
- I found no Mongolian validation of Sentinel-1 change-detection soil moisture against in-situ or NAMEM measurements on kastanozems.
- I found no study quantifying the soil-brightness bias of NDVI specifically on Mongolian kastanozems.
- I found no sourced soil-texture-specific thresholds for S1 "dry/wet" classes. The thresholds suggested above are inferences.

---

## (c) Agronomic meaning of wind/water erosion classes, with Mongolian evidence and recommended practices

### Takeaway
Erosion on Mongolian cropland is large and is mainly wind erosion of bare, tilled summer fallow in spring. It removes humus-rich topsoil, which lowers water-holding and fertility. Mongolian, Kazakh and Chinese evidence consistently supports minimum or no-till, stubble retention and replacing black (tilled) fallow with chemical or stubble fallow. I found no Mongolian-calibrated "yield loss per erosion class" table, so the tool should describe classes qualitatively ("topsoil partly or largely lost, lower water-holding") rather than promise a percentage.

### Cited Findings
- **Arable land degradation.** 46.5% of arable land is degraded (12.9% strong, 28.2% medium). The same deck also states 58.9% "slightly degraded", which cannot fit within 46.5%, so the breakdown is internally inconsistent — [Batkhishig, Soils of Mongolia, FAO GSP 2015](https://www.fao.org/fileadmin/user_upload/GSP/docs/asia_2015/Mongolia_2015a.pdf). **Flag as unreliable** until checked against the original source.
- **Kastanozem cropland.** 42.5% of cropland kastanozem is affected by erosion (citing the Ministry of Food, Agriculture and Light Industry) — [Enkhtuya, FAO IRIBS](https://www.fao.org/fileadmin/user_upload/GSP/INBS/1st_IRIBS_meeting/9_Mongolia_IRIBS_Mongolia_Enkhtuya_B.pdf)
- **Wind erosion totals.** About **35–50 t/ha** of soil has been lost from cultivated land to wind erosion over about 30 years — per search extract of a Mongolian soil-science overview ([Batkhishig, FAO GSP 2015](https://www.fao.org/fileadmin/user_upload/GSP/docs/asia_2015/Mongolia_2015a.pdf); attribution from the search extract, not checked against the full text)
- **¹³⁷Cs erosion rates [MN-measured].**
  - Baga Boor valley (central Mongolia): 0.93–23.83 t/ha/yr, mean 5.6 t/ha/yr
  - Agricultural sites: **32.6 t/ha/yr at Nomgon soum (Selenge)** and **49.6 t/ha/yr at Sümber soum (Töv)**

  Source: [Human Impact and Land Degradation in Mongolia (Land Portal)](https://landportal.org/library/resources/human-impact-and-land-degradation-mongolia). These come from a few sites and are not nationally representative.
- **Inner Mongolia analogue (China, not Mongolia).** Wind erosion of up to **340 t/ha in a single spring** was recorded on tilled fields, and the authors strongly recommend abandoning tillage on fallow fields — [Hoffmann et al. 2011, Assessment of extreme wind erosion in Inner Mongolia](https://fs.wp.odu.edu/wp-content/uploads/sites/1629/2017/04/Assessment-of-extreme-wind-erosion-Hoffmann.pdf). ¹³⁷Cs has been used to separate wind and water erosion in the agro-pastoral ecotone of northern China — [PMC12034782](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12034782/)
- **Main grain region.** Selenge and Töv, with Khentii, Bulgan and Arkhangai, form the main grain-producing region — [ADRC Country Report](https://www.adrc.asia/countryreport/MNG/MNGeng98/index.pdf)
- **World Bank (1995).** Soil moisture is the most limiting constraint. Deep cultivation depletes soil moisture and leads to erosion by strong spring winds. Reduced tillage with purpose-designed equipment is the best means to conserve moisture and reduce wind erosion, and minimum tillage in spring is "highly desirable" — [World Bank Report 13882-MOG, Mongolia Prospects for Wheat Production](https://documents1.worldbank.org/curated/en/115771468761408151/pdf/multi-page.pdf)
- **Conservation agriculture in Mongolia.** In the wheat–fallow system, no-till with direct seeding reduced wind and water erosion and improved soil moisture retention (citing Bachmann & Friedrich 2002) — [Conservation Agriculture in Mongolia](https://www.researchgate.net/publication/228492873_Conservation_Agriculture_in_Mongolia)
- **FAO projects.** These showed conservation agriculture to be technically viable in northern Kazakhstan and Mongolia. In Kazakhstan, zero-till wheat yielded about 25% more than conventional tillage — [FAO AGSE Working Document 4, Conservation agriculture](https://www.fao.org/4/j8349e/j8349e.pdf)
- **Mongolian economic study.** Minimum tillage is "the most economical and ecologically efficient technology" for wheat production in Mongolia — [MJAS, Economical and ecological efficiencies of energy-saving technology](https://mongoliajol.info/index.php/MJAS/article/download/235/236)
- **Fallow type.** One CIMMYT-hosted Central Asia report found that fallow type did not significantly affect wheat yields — [CIMMYT, Increasing Wheat Production in Central Asia](https://repository.cimmyt.org/server/api/core/bitstreams/01dcfd9d-774b-43e6-9b8e-832a0f7851bb/content)
- **Mulching [MN-measured].** Mulch increased stored moisture by 8.6 mm in 0–100 cm (to 148.4 mm) — [MJAS 591](https://mongoliajol.info/index.php/MJAS/article/download/591/571)
- **Chinese analogue (not Mongolia).** No-till with full straw return improved 0–40 cm soil moisture and bulk density and increased spring wheat yield — [Tillage pattern & planting density, spring wheat](https://journal30.magtechjournal.com/bfnyxb/EN/abstract/abstract9024.shtml)
- **Darkhan (Plant Science and Agricultural Research Institute).** Research surfaced on varieties, not tillage. Darkhan-212 yielded 4.28 t/ha with high drought tolerance — [MJAS, Darkhan-212](https://www.mongoliajol.info/index.php/MJAS/article/view/1607); [Results of spring wheat variety trials](https://www.mongoliajol.info/index.php/MJAS/article/view/1539)
- **Engineering paper.** A Mongolian engineering paper discusses crop-farming machinery and climate change (UN-CSAM) — [Engineering problems of crop farming in Mongolia](https://un-csam.org/sites/default/files/2021-01/01mn.pdf)

### Inferences
- **Farmer-facing meaning of erosion classes** (qualitative, consistent with the humus and moisture evidence above):
  - **None or slight:** topsoil largely intact. Normal water-holding applies, and the main message is protection.
  - **Medium:** part of the humus layer is lost. Expect lower humus (<2.5%), lower PAW and a faster crop response to drought. Fertiliser response may be less reliable.
  - **Strong:** much of the humus layer is gone, and carbonate or compact subsoil may be near the surface. PAW and fertility are low, the soil is brighter (affecting NDVI) and crusting is more likely. These fields are candidates for perennial forage or retirement.

  Present these as risk descriptors, without a numeric yield loss.
- **Practice recommendations to attach to wind-erosion classes** (directly supported by WB 1995, the CA-in-Mongolia paper, Hoffmann 2011 and FAO CA):
  - minimum or no-till with direct seeding
  - keep stubble standing over winter and spring, which also traps snow
  - chemical or stubble fallow instead of black tilled fallow
  - avoid spring deep tillage
  - strip cropping or field orientation across the prevailing (often NW) wind
  - shelterbelts
- **For water-erosion classes** (slopes): contour tillage, grassed waterways, avoiding fallow on steep slopes, and converting strongly eroded slopes to perennials.
- **Linking erosion to the satellite layers.** Where the erosion map shows medium or strong wind erosion and S2 shows bare soil in April–May (fallow or post-tillage), the tool can raise a "wind-erosion exposure" flag. This is a rule-based inference, not a validated model.

### Gaps
- I found no Mongolian erosion-class definitions (for example, the fraction of the A horizon lost per class) or a yield-loss-by-class table. The standard Soviet/Mongolian convention is roughly: slight = less than half of the A horizon lost; medium = more than half lost; strong = A plus part of B lost. This is unsourced here and needs verification from the map's legend or methodology note.
- I found no recent (2015–2026) peer-reviewed Mongolian plot trial comparing no-till with conventional tillage on soil loss or wheat yield. Darkhan and MULS tillage trials did not surface in English or Mongolian searches.
- The 2026 spring-wheat area (~318 thousand ha) was given in the brief and not independently verified here.

---

## (d) Global and national gridded soil data to cross-check the map

### Takeaway
SoilGrids 2.0 (250 m) and HWSD v2.0 (about 1 km) can serve as consistency checks for texture, organic carbon and depth. Mongolia, however, is explicitly data-sparse in SoilGrids' training profiles, and I found no Mongolia-specific accuracy assessment. Comparable work in China shows both products are beaten by regional maps. The national cropland soil map should govern where it disagrees with the global products; disagreements should be shown as "uncertain".

### Cited Findings
- **SoilGrids 2.0** (Poggio et al. 2021) is a quantile-random-forest global product at **250 m** with uncertainty (prediction intervals). Its authors note that for "large countries in Asia, such as Kazakhstan, India or **Mongolia**, the number of profiles is low relative to area" — [Poggio et al. 2021, SOIL 7:217](https://soil.copernicus.org/articles/7/217/2021/); [ResearchGate copy](https://www.researchgate.net/publication/346758737_SoilGrids_20_producing_quality-assessed_soil_information_for_the_globe). The exact Mongolian profile count could not be retrieved. SoilGrids publishes six standard depths (0–5, 5–15, 15–30, 30–60, 60–100, 100–200 cm) **[REF, not fetched]**.
- **SoilGrids250m (v2017) background** — [Hengl et al. preprint](https://files.isric.org/public/documents/soilgrids250m_global_gridded_preprint.pdf)
- **HWSD v2.0** (FAO & IIASA 2023) has 1 km resolution and seven depth layers derived from WISE30sec. It gives morphological, chemical and physical attributes per soil mapping unit, not per pixel — [HWSD v2.0 (ResearchGate)](https://www.researchgate.net/publication/367654807_Harmonized_World_Soil_Database_version_20); [mapping-unit example](https://www.researchgate.net/figure/Example-of-soil-mapping-unit-information-contained-in-HWSD-v20_tbl1_367654807)
- **Accuracy in neighbouring China.** CSDLv2 generally outperformed SoilGrids 2.0 and HWSD 2.0 on held-out profiles. SoilGrids 2.0 significantly overestimated total nitrogen, while HWSD 2.0 underestimated it — [Shi et al. 2025, ESSD 17:517](https://essd.copernicus.org/articles/17/517/2025/)
- **Regional comparison (region not stated in the extract).** A local map reached R² = 0.62 (RMSE 4.84 g/kg, n = 322), against R² = 0.14 for SoilGrids250m and 0.15 for HWSD — per search extract, source paper not identifiable from the result list. **Do not cite this as Mongolian.**
- **Mongolian national soil data.** The Batkhishig 2015 FAO deck notes its statistics derive from "soil pedon data before 2000" — [Batkhishig, FAO GSP 2015](https://www.fao.org/fileadmin/user_upload/GSP/docs/asia_2015/Mongolia_2015a.pdf)
- **Cropland change.** Mongolian cropland extent changed greatly after 1990 through post-socialist abandonment and re-cultivation, which affects which polygons are actually cropped — [Post-socialist cropland changes and abandonment in Mongolia](https://www.researchgate.net/publication/325109871_Post-socialist_cropland_changes_and_abandonment_in_Mongolia)

### Inferences
- **Recommended cross-check logic.**
  - For each field, compare the map's texture class with SoilGrids clay/sand at 0–30 cm, converted to USDA class and then crosswalked to Kachinsky.
  - Where they disagree by more than one class, show "texture uncertain", and give a PAW range covering both classes rather than one number.
  - Use SoilGrids' 5–95% prediction interval as the visible uncertainty.
- **Which governs.** The national 1:1M or cropland soil map, which is based on Mongolian field surveys, governs over the global grids for class labels. SoilGrids may add within-polygon variation, but should not override the map's class.
- **HWSD v2 is mapping-unit-based (about 1 km).** It is too coarse for field-level advice and suits only regional sanity checks.

### Gaps
- I found no published accuracy statistics for SoilGrids 2.0 or HWSD v2 over Mongolia, and no count of Mongolian WoSIS profiles.
- I could not confirm which source HWSD v2 uses for Mongolia (whether the Mongolian 1:1M national map or the older FAO-UNESCO DSMW), or the national 1:1M map's scale, legend and accuracy.
- I found no Mongolian digital soil mapping study (for example of SOC or texture on Selenge/Töv cropland) to benchmark the global products.
- Hosts that must be allowed to verify these items: fao.org, researchgate.net, soil.copernicus.org, montsame.mn, atmos.illinois.edu.
