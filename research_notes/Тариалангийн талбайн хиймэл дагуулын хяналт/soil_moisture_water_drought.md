# Field-level soil moisture, surface water / waterlogging and drought stress from free satellite and model data (browser-only app, Mongolia)

Research date: 2026-12-01. Method note: `land.copernicus.eu` and `open-meteo.com` could not be fetched directly from this research session because those hosts are not allowed in its network settings. Claims about them come from search-engine snippets of their pages and are marked "(snippet)". If they matter, re-verify them once those hosts are allowed. Items stated from background knowledge and not verified in this session are listed under Gaps, not under Cited Findings.

## 1. Sentinel-1 SAR surface soil moisture at field scale (change detection, CLMS SSM 1 km, RTC + water cloud model)

### Takeaway
No operational, free, near-real-time Sentinel-1 soil moisture product covers Mongolia at field scale in late 2026. The Copernicus 1 km SSM is still produced, but it covers **Europe only**. TU Wien's global 1 km Sentinel-1 product is a static research archive for 2016–2024. The only global field-scale SAR route is to compute it yourself from Sentinel-1 RTC/GRD backscatter, by change detection or a water cloud model. Expect an RMSE of about 0.04–0.06 m³/m³ at best on bare or sparse fields. Accuracy gets worse under dense crops, and the method does not work on frozen or snow-covered soil. An honest per-field display is a relative wetness index (0–100 %, dry to wet relative to the pixel's own history), not absolute m³/m³.

### Cited Findings
**Copernicus Land Monitoring Service (CLMS) SSM 1 km: status and coverage**
- CLMS lists "Surface Soil Moisture 2014–present (raster 1 km), Europe, daily – version 1" as validated and regularly updated, i.e. still produced. — [CLMS product page](https://land.copernicus.eu/en/products/soil-moisture/daily-surface-soil-moisture-v1.0) (snippet)
- The CLMS soil-moisture overview says the 1 km product covers **Europe** and combines Sentinel-1 C-band SAR with ASCAT-based data. The global soil-moisture product is coarser, about 0.1° / 12.5 km. — [CLMS soil-moisture API page](https://land.copernicus.eu/api/en/products/soil-moisture) (snippet). **Mongolia is therefore not covered by the 1 km SSM.**
- Sentinel-1C data has been ingested into the SSM 1 km near-real-time chain since 1 Feb 2026. — [CLMS production update, S1C](https://land.copernicus.eu/en/production-updates/integration-of-sentinel-1c-data-in-surface-soil-moisture-ssm-1-km-v1-product) (snippet)
- A CLMS notice on Sentinel-1D integration says the product relies on Sentinel-1C and 1D from 29 June 2026, when Sentinel-1A retires. The search summary flagged an ambiguous date in that notice (it also mentions 2029). — [CLMS production update, S1D](https://land.copernicus.eu/en/production-updates/integration-of-sentinel-1d-data-in-surface-soil-moisture-ssm-1-km-v1-product) (snippet; unresolved conflict)
- Coverage dropped from 4 Jul to 26 Aug 2024 (SSM v1.2.1) because less Sentinel-1 input data arrived. — [CLMS notice](https://land.copernicus.eu/en/production-updates/reduction-in-coverage-of-surface-soil-moisture-1-km-product-and-quality-of-soil-water-index-1-km-product-during-the-period-04-07-2024-to-26-08-2024) (snippet)
- Radio-frequency interference affects some Sentinel-1 acquisitions over eastern Europe and degrades SSM there. — [CLMS RFI notice](https://land.copernicus.eu/en/production-updates/radio-frequency-interference-affecting-surface-soil-moisture-products) (snippet). Whether RFI affects Mongolia is unknown.
- Soil Water Index (SWI) 1 km Europe v1 (2015–2025) is marked **SUPERSEDED**. SWI v2 (2025–present) is "Not validated". — [CLMS SWI v1](https://land.copernicus.eu/en/products/soil-moisture/daily-soil-water-index-europe-1km); [CLMS SWI v2](https://land.copernicus.eu/en/products/soil-moisture/daily-soil-water-index-europe-1km-v2) (snippets)

**TU Wien global 1 km Sentinel-1 SSM (research dataset)**
- "A global soil moisture product at 1 km resolution based on Sentinel-1 (2023–2024)" was published on PANGAEA in May 2025 under CC-BY 4.0. It uses a dual-polarisation (VV+VH) algorithm and provides daily ascending and descending GeoTIFFs. Open water, permanent wetlands, **frozen ground, snow/ice** and urban areas are masked. An earlier version covers 2016–2022 ([PANGAEA.968754](https://doi.pangaea.de/10.1594/PANGAEA.968754)). The method is described in RSE 318 (2025) 114579 (Fan, Wagner, Dorigo, Gruber et al.). — [PANGAEA.982398](https://doi.pangaea.de/10.1594/PANGAEA.982398); [B2FIND record](https://b2find.eudat.eu/dataset/3db02baf-d687-57eb-ae41-f4597bfc885a)
- It is not described as an operational or near-real-time service. Valid data runs only to the end of 2024. — [PANGAEA.982398](https://doi.pangaea.de/10.1594/PANGAEA.982398)

**Field-scale retrieval yourself (change detection / water cloud model (WCM)): reported accuracy**
- A water cloud model with NDVI as the vegetation descriptor on Sentinel-1 over agricultural fields gave RMSE ≈ 5.6 vol.% (0.056 m³/m³). VV+VH backscatter and the polarisation ratio as crop descriptors gave similar accuracy. — [IRD study (PDF)](https://horizon.documentation.ird.fr/exl-doc/pleins_textes/2023-11/010090305.pdf)
- Sentinel-1 VV change detection in a semi-arid Mediterranean area reached r up to 0.89 and RMSE 0.042 m³/m³. — reported via search summary of [MDPI Remote Sensing 14(16) 4042 (PDF)](https://mdpi-res.com/d_attachment/remotesensing/remotesensing-14-04042/article_deploy/remotesensing-14-04042.pdf); the exact paper-to-figure match was not verified in the full text.
- Older WCM results with C-band ASAR over semi-arid land gave RMSE ≈ 0.06 m³/m³. — [search summary of field-scale SAR literature; see e.g. PMC5621168](https://pmc.ncbi.nlm.nih.gov/articles/PMC5621168)
- Downscaling 1 km SM to field scale with Sentinel-1 VV and Sentinel-2-derived vegetation water content (radiative-transfer/WCM-type) is an active research route. — [Augsburg/TGRS-type paper (PDF)](https://opus.bibliothek.uni-augsburg.de/opus4/frontdoor/deliver/index/docId/115622/file/RTM-Based_Downscaling_of_Medium_Resolution_Soil_Moisture_Using_Sentinel-1_Data_Over_Agricultural_Fields.pdf); a knowledge-guided deep-learning field-scale S1 approach (2025) — [arXiv 2505.00265](https://arxiv.org/pdf/2505.00265)
- A dual-pol vegetation index outperformed NDVI as the WCM vegetation descriptor over croplands and shrublands (Advances in Space Research, 2022). — search summary only; primary not fetched.

**Sentinel-1 constellation (affects revisit and continuity)**
- Sentinel-1B ended in Aug 2022 (Dec 2021 anomaly; power issue disabled the radar). Sentinel-1C launched 5 Dec 2024 on Vega-C to replace it. Sentinel-1D launched 4 Nov 2025 on Ariane 6 and was declared operational by about May 2026. Sentinel-1A has reached end of mission ("Time to say goodbye to Sentinel-1A"). — [ESA S1D launch press release](https://www.esa.int/Newsroom/Press_Releases/Copernicus_Sentinel-1D_reaches_orbit_on_Ariane_6); [ESA S1 archive](https://www.esa.int/Applications/Observing_the_Earth/Copernicus/Sentinel-1/(archive)/0); [ESA "Time to say goodbye to Sentinel-1A"](https://www.esa.int/Applications/Observing_the_Earth/Copernicus/Sentinel-1/Time_to_say_goodbye_to_Sentinel-1A); [ESA DE: S1D einsatzbereit](https://www.esa.int/Space_in_Member_States/Germany/Sentinel-1D_ist_einsatzbereit_ein_Meilenstein_fuer_Europas_Radarmission); [NASASpaceflight](https://www.nasaspaceflight.com/2025/11/sentinel-1d-launch/)

### Inferences
- With Sentinel-1C+1D operating as a pair, a given field in Mongolia should get roughly one acquisition per 6 days per orbit geometry once the 12-day/2-satellite pattern is restored. This assumes Mongolia is in the systematic observation plan, which was not verified (see Gaps).
- For a farmer tool, Sentinel-1 VV change detection on RTC gamma0 (dry reference = low percentile, wet reference = high percentile over ≥1–2 years per pixel) gives a relative wetness 0–1 per 10–20 m pixel. Averaging the pixels inside a field polygon reduces speckle. Calling it "m³/m³" would overstate accuracy. Speckle at 10 m means field means (≥0.5–1 ha) are needed.
- **Mongolia-specific limits:** soil is frozen and snow-covered roughly Oct/Nov–Apr. Spring thaw and freeze/thaw cycles cause large backscatter jumps that change detection misreads as moisture. Cultivation, tillage and stubble (roughness changes) and wheat canopies in July–August also bias VV. Masks for frozen soil (e.g. ERA5-Land or Open-Meteo soil temperature < 0–1 °C) and for snow are needed.

### Gaps
- I could not open the CLMS pages directly to confirm whether a global 1 km SSM (S1) still exists or was ever global. Older Copernicus Global Land Service material (pre-2023) is sometimes remembered as offering global 1 km SSM. Current CLMS pages describe it as Europe-only (snippet). Treat "Europe-only" as the best current evidence.
- The Sentinel-1C/1D observation scenario over Mongolia (IW mode frequency, both orbit directions) was not verified.
- I found no Sentinel-1 field-scale soil moisture validation in Mongolian cropland.

## 2. Optical options: OPTRAM (Sadeghi 2017) with Sentinel-2 SWIR transformed reflectance, NDMI

### Takeaway
OPTRAM is the most practical optical field-scale soil-moisture proxy for a browser app. It needs only Sentinel-2 B4/B8/B12 (or Landsat) and gives a 0–1 normalised moisture W per 10–20 m pixel. Published RMSE ranges from about 0.03 m³/m³ (site-calibrated, original authors) to 0.05–0.09 m³/m³ (independent tests, regional calibration). It only works on cloud-free days, saturates under dense canopy, and needs a scene- or region-specific "trapezoid" calibration (dry and wet edges). Present it as relative wetness.

### Cited Findings
- Sadeghi, Babaeian, Tuller & Jones (2017), *The optical trapezoid model: a novel approach to remote sensing of soil moisture applied to Sentinel-2 and Landsat-8 observations*, RSE 198:52–68. OPTRAM uses SWIR transformed reflectance (STR = (1−R_SWIR)²/(2·R_SWIR)) against NDVI. Its accuracy is reported comparable to thermal-based TOTRAM while using only optical bands. Validation was done at Walnut Gulch (AZ) and Little Washita (OK). — [Univ. Arizona record](https://experts.arizona.edu/en/publications/the-optical-trapezoid-model-a-novel-approach-to-remote-sensing-of/); [full text, CORE](https://core.ac.uk/download/220133805.pdf)
- The authors' 2017 MOISST workshop slides show Sentinel-2 OPTRAM RMSE ≈ 0.026–0.031 cm³/cm³ with local calibration and ≈ 0.045–0.059 in another comparison. These are slide figures, not the final journal table. — [MOISST 2017 slides](https://apps.dasnr.okstate.edu/SSL/soilphysics.okstate.edu/research/moisst/2017-moisst-workshop/%20Morteza%20-%20OPTRAM%20presentation.pdf)
- An independent Italian test (Sentinel-2 vs in-situ TDR) found mean RMSE 0.054 cm³/cm³ (standard) and 0.065 (site-specific calibration). Site calibration did not help here. — [Ambrosone et al., JAG 2020 (iris.cnr.it PDF)](https://iris.cnr.it/retrieve/5cc21341-67e0-426f-8ce5-d8afe47ae45d/1-s2.0-S0303243419312760-main.pdf)
- California Central Valley: RMSE ≈ 0.09 m³/m³ with valley-wide calibration and ≈ 0.05 with land-cover-specific calibration. — [Frontiers in Remote Sensing 2025, 1519420](https://www.frontiersin.org/journals/remote-sensing/articles/10.3389/frsen.2025.1519420/pdf)
- A plot-level OPTRAM study with Sentinel-2 (Hungary, Univ. Szeged) exists for agricultural plots. — [Szeged repository PDF](https://publicatio.bibl.u-szeged.hu/39820/1/OpticalTrapezoidModelOPTRAMmodel-basedplot-levelsoilmoisturemappingusingSentinel-2imagery.pdf)
- In Mongolian grasslands, NDWI (a NIR–SWIR water index, the same family as NDMI) correlated best with soil moisture in steppe regions. — [Remote Sensing 9(7):650 (2017)](https://mdpi.com/2072-4292/9/7/650)

### Inferences
- Conflict: original-author RMSE (~0.03) is roughly half the independent results (0.05–0.09). The honest figure to communicate is ±0.05–0.09 m³/m³ absolute, or relative only.
- NDMI = (B8A−B11)/(B8A+B11) is mainly a canopy water content index. On bare spring fields (May–early June in Mongolia) it reflects surface soil wetness. Once the canopy closes it reflects crop water status. It is a good "crop water stress" layer but should not be labelled soil moisture.
- OPTRAM and NDMI in a browser: both need only reflectance COGs read per field (e.g. geotiff.js on Planetary Computer `sentinel-2-l2a`), plus the SCL band for cloud and shadow masking. Mongolia's summer convective clouds will leave gaps of 1–3 weeks at times. Sentinel-1 fills those gaps.

### Gaps
- I did not retrieve the exact RMSE table from the 2017 RSE paper.
- I found no OPTRAM validation in Mongolia or Inner Mongolia cropland.

## 3. Coarse references: SMAP L3/L4 9 km, SMAP/Sentinel-1 L2 3 km, ERA5-Land, NASA Crop-CASMA

### Takeaway
SMAP is still operating (extended mission). L3/L4 products are being produced, but they need a NASA Earthdata login and so cannot be called anonymously from a browser. The **SMAP/Sentinel-1 3 km product (SPL2SMAP_S) has been paused since 1 July 2026** while it migrates to Sentinel-1C/1D input. Crop-CASMA is **US-only**. ERA5-Land (~9–10 km, 4 soil layers) is the most practical root-zone and frozen-soil reference. It is reachable anonymously via Open-Meteo.

### Cited Findings
- SMAP is "Operational (extended)". The prime mission ended in 2018. — [eoPortal SMAP](https://www.eoportal.org/satellite-missions/smap); [NASA GSFC project page](https://science.gsfc.nasa.gov/earth/HBG/projects/61)
- SMAP L4 soil moisture (SPL4SMGP v007) and L3 (SPL3SMP v009) are listed in the NASA Earthdata catalog. A March 2026 NSIDC notice covered maintenance downtime for near-real-time SMAP radiometer products. This implies production continues in 2026. — [Earthdata SPL4SMGP v007](https://www.earthdata.nasa.gov/fr/data/catalog/nsidc-cprd-spl4smgp-007); [Earthdata SPL3SMP v009](https://www.earthdata.nasa.gov/data/catalog/nsidc-cprd-spl3smp-009-0); [NSIDC notice](https://nsidc.org/ru/node/431722) (snippet)
- **SPL2SMAP_S v3 (SMAP/Sentinel-1, 3 km, 1 km experimental):** "Due to end of operations for Sentinel-1A input data, SPL2SMAP_S forward processing was paused on 01 July 2026. The mission is currently working to migrate production to use Sentinel-1C/1D input data." Platforms listed: SMAP, S1A, S1B, from 31 Mar 2015. The 3 km product is validated. The 1 km product is not validated and "should be used with caution". v2 is retired. — [NSIDC SPL2SMAP_S](https://nsidc.org/data/SPL2SMAP_S); [v3 user guide](https://nsidc.org/sites/default/files/spl2smap_s-v003-userguide_0.pdf)
- NASA Earthdata Harmony transformation services are available for SMAP L2–L4. — [NSIDC notice](https://nsidc.org/data/user-resources/data-announcements/user-notice-nasa-earthdata-harmony-data-transformation-services-now-available-smap-l2-l4-data-sets)
- I found no source confirming a 2026 budget termination of SMAP. The only 2026 termination found concerns Suomi-NPP data delivery (ending 1 Nov 2026). — search result summary of [Earthdata](https://www.earthdata.nasa.gov/) pages (unverified detail)
- **Crop-CASMA** (USDA NASS, George Mason Univ., NASA; launched March 2021) is a free web tool for the **contiguous US**. It shows 1 km soil moisture derived from SMAP, MODIS LST and soil texture, plus 9 km root zone from NASA GSFC, as anomalies vs 2015–present, updated daily with about a 3-day delay. Sources define the depths differently (surface "top 2 inches", root zone "top 3.2 ft" vs "top 1 m"). — [NASS Crop-CASMA metadata](https://www.nass.usda.gov/Research_and_Science/Cropland/metadata/metadata_cropcasma.htm); [JPL news](https://www.jpl.nasa.gov/news/nasa-data-powers-new-usda-soil-moisture-portal/); [Drought.gov](https://www.drought.gov/index%2Ephp/data-maps-tools/crop-condition-and-soil-moisture-analytics-tool-crop-casma)
- **ERA5-Land:** hourly data from 1950 to present, from the Copernicus Climate Data Store. A third-party summary lists soil moisture at 0–7, 7–28 and 28–100 cm. — [CDS ERA5-Land](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-land); [meteoblue changelog](https://business.meteoblue.com/changelog/era5-land-dataset-api)
- Open-Meteo's Historical Weather API (`/v1/archive`) automatically uses ERA5-Land (~10 km) for single-point requests, including soil temperature and soil moisture. — [Open-Meteo historical API docs](https://open-meteo.com/en/docs/historical-weather-api) (snippet); [Open-Meteo blog](https://openmeteo.substack.com/p/historical-weather-data-from-1940)
- **Mongolia validation:** SMOS estimated surface SM with accuracy ≈ 0.045 m³/m³ in steppe on the Mongolian Plateau. Mongolia's in-situ SM network is "limited to the urban and protected natural areas", and "few studies … have compared satellite SM products with in situ measurements in Mongolia". — [Land 8(9):142 (2019)](https://mdpi.com/2073-445X/8/9/142); [Göttingen PhD thesis (Oyudari Vova)](https://ediss.uni-goettingen.de/bitstream/21.11130/00-1735-0000-0008-5881-3/1/PhDThesis_OyudariVova.pdf)
- Over Inner Mongolia (24 in-situ sites), SMAP had the lowest RMSE and bias of SMAP, SMOS and GLDAS, and performed best over grassland and low vegetation. — [J. Hydrology: Regional Studies 2022 (DOAJ)](https://doaj.org/article/77be82b4d60742109663f597dae83918); [triple collocation, Inner Mongolia](https://commons.emich.edu/fac_sch2022/31)

### Inferences
- In a farmer app, use ERA5-Land or Open-Meteo soil moisture (0–7 / 7–28 / 28–100 cm) as the "regional background and root zone" layer, explicitly labelled ~10 km and not field-specific. Use its soil temperature to mask frozen soil for the SAR layer.
- SMAP L3/L4 adds independent observation-based information, but Earthdata authentication makes it unsuitable for an anonymous browser app. It would need a backend proxy or pre-processed tiles.
- SPL2SMAP_S cannot be relied on for 2026 operations until NSIDC announces that S1C/1D processing has resumed.

### Gaps
- I did not verify SMAP's FY2026/27 budget status. No termination evidence was found.
- I did not verify whether NSIDC or Earthdata endpoints send CORS headers.
- No Kherlen-basin-specific SMAP validation was found.

## 4. Drought / vegetation-stress indices usable per field (VCI, TCI, VHI, NDVI anomaly, evaporative stress); what NAMEM/IRIMHE uses

### Takeaway
Kogan's VCI, TCI and VHI are well-defined, 0–100 per-pixel historical normalisations. At field scale, VCI can be computed from Sentinel-2/HLS NDVI, but it needs a multi-year same-date baseline. Sentinel-2 L2A has only been available since about 2017–2018, so the per-field baseline is short (~8 seasons). TCI needs thermal data (Landsat 100 m resampled to 30 m, or MODIS/VIIRS 1 km), so a field-level VHI is effectively Landsat-limited. In Mongolia, research and the National Remote Sensing Center (under IRIMHE/NAMEM) use VHI, NDWI, NDDI and VCI for grassland drought. I found no confirmed official cropland product list.

### Cited Findings
- NOAA VH formulas: VCI = 100·(NDVI−NDVImin)/(NDVImax−NDVImin); TCI = 100·(BTmax−BT)/(BTmax−BTmin); VHI = a·VCI + (1−a)·TCI. Min and max are multi-year per-pixel extremes of smoothed weekly data. Values range 0 (extremely bad) to 100 (optimal). — [NOAA OSPO VIIRS VHP algorithm](https://www.ospo.noaa.gov/products/land/vegetation/vhp/algo.html); [NOAA STAR VH background](https://www.star.nesdis.noaa.gov/smcd/emb/vci/VH/vh_TechniqueBackground.php)
- In dry ecosystems both VCI and TCI are used as predictors. In wet ecosystems TCI is mostly used. NOAA's VH product is global, 4 km, 7-day composite. — [NOAA STAR VH background](https://www.star.nesdis.noaa.gov/smcd/emb/vci/VH/vh_TechniqueBackground.php); [NOAA STAR VH intro](https://star.nesdis.noaa.gov/smcd/emb/vci/VH/index.php); [VH ATBD](https://www.ospo.noaa.gov/resources/documents/pdf/Vegetation%20Health%20Product%20Algorithm%20Theoretical%20Basis%20Document.pdf)
- Mongolian grassland (2017): VHI and NDWI were the best-performing indices, and a combined model is recommended. VHI correlated most with the precipitation-evaporation (PED) index (max R 0.75) and TCI with soil moisture (max R 0.58). In desert steppe VCI tracked biomass and SM best. NDDI has been adopted by Mongolia's National Remote Sensing Center for grassland monitoring. — [Remote Sensing 9(7):650](https://mdpi.com/2072-4292/9/7/650)
- A dekadal Vegetation Drought Index (VDI) for arid and semi-arid grassland related more closely to site soil moisture than VHI. — [Remote Sensing 13(3):414 (2021)](https://mdpi.com/2072-4292/13/3/414)
- A MODIS satellite-based aridity index (SbAI, 2001–2013) identified drought in Mongolia better than other indices tested. — [Mongolia drought index paper, search summary; journal.num.edu.mn](https://journal.num.edu.mn/gi/article/download/9661/8466/19088) (attribution of this finding to this exact URL not fully verified)
- An operational satellite drought monitoring and early-warning system for Mongolia (Univ. Tokyo DMEWS) provides near-real-time daily drought maps, monthly drought indices and vegetation index maps. — [Univ. Tokyo DMEWS Mongolia](https://wtlab.iis.u-tokyo.ac.jp/DMEWS/Mongolia)

### Inferences
- Recommended field layers:
  - (a) **NDVI anomaly** = field-mean NDVI minus the median of the same 10-day window in prior years (Sentinel-2 since 2017, or HLS/Landsat since ~2013 for a longer baseline). Show it in z-score or percentile terms.
  - (b) **Field VCI** computed against the same baseline. Warn users that with fewer than about 8 years the min/max are unstable, and that crop rotation and fallow change the baseline. VCI suits continuous wheat and fallow systems poorly unless the baseline is crop-matched.
  - (c) **TCI/VHI** only at Landsat thermal (ST_B10, 100 m native) or at regional 1 km. A per-field TCI is noisy because of the 8–16-day revisit and clouds.
  - (d) **Evaporative stress** from Open-Meteo `et0_fao_evapotranspiration` plus precipitation, as a water balance (P − ET0). This is a ~10 km weather-based signal, not field-observed.
- For Mongolia, the literature says the official focus is grassland and pasture. Cropland drought tools would be new. Aligning with NRSC indices (VHI, NDDI, NDWI) would make outputs comparable with what NAMEM/IRIMHE publish.

### Gaps
- I could not confirm the current official NAMEM/IRIMHE operational index list, its update frequency, or a public data portal or API. I found no CORS-accessible NAMEM data service.
- The NOAA VHI weight *a* was not given in the retrieved text (it is commonly 0.5, but this was not verified here).
- No evaporative stress product (e.g. ESI from ALEXI) was found that is free, global at field scale and browser-accessible.

## 5. Water cover / waterlogging: NDWI (McFeeters), MNDWI (Xu), Sentinel-1 VV thresholds for flooded fields

### Takeaway
Open-water ponding on fields can be mapped from Sentinel-2 MNDWI (B3/B11, 20 m) on clear days, and from Sentinel-1 VV/VH low backscatter in all weather. The SAR threshold should be scene-adaptive (Otsu, typically about −15 to −20 dB in VV), or pre/post change detection should be used, not a fixed number. Waterlogging under a crop canopy (not open water) is hard to see. SAR can show it as increased backscatter (double bounce), and NDMI as a wet signal, but neither is reliably validated for this use.

### Cited Findings
- **Fixed thresholds are not supported by the evidence found.** Otsu on Sentinel-1 VV gave a −14.9 dB threshold for a 2019 Iran flood (overall accuracy > 90 %). A single-scene Otsu tutorial found an open-water peak near −22 dB and a threshold near −15 dB, with some water overestimated. — [Springer chapter (Moharrami et al.)](https://link.springer.com/chapter/10.1007/978-3-031-26588-4_42); [SPIE 13263 Otsu flood](https://proceedings.spiedigitallibrary.org/conference-proceedings-of-spie/13263/132630N/Rapid-flood-monitoring-based-on-Otsu-threshold-and-damage-assessment/10.1117/12.3040715.full)
- Mekong Delta: dynamic Otsu on VH agreed with Sentinel-2 water maps at R² = 0.97 for rivers but only R² = 0.88 (RMSE 3.88 %) in paddy fields. Agricultural fields are harder. — [TU Delft record (Tran et al. 2022, RS 14:5721)](https://repository.tudelft.nl/record/uuid:fa9a133c-8cb3-4e4a-935a-4144c3cd4a70)
- Otsu fails when water is a small fraction of the scene (no bimodal histogram). Pre/post change detection (mean change ≈ −1.7 dB VV, −2.8 dB VH in one Peru study) is an alternative. — [MDPI Remote Sensing 18:3756 (PDF)](https://mdpi-res.com/d_attachment/remotesensing/remotesensing-18-03756/article_deploy/remotesensing-18-03756.pdf)
- In Mongolian steppe, NDWI (Gao-type NIR/SWIR) tracked soil moisture best among the indices tested. — [Remote Sensing 9(7):650](https://mdpi.com/2072-4292/9/7/650)

### Inferences
- Practical recipe:
  - (1) Sentinel-2: MNDWI = (B3−B11)/(B3+B11) > 0 means water. Use McFeeters NDWI = (B3−B8)/(B3+B8) > 0 as a 10 m alternative. Mask clouds, cloud shadows and snow with SCL, because snow is also strongly positive on MNDWI.
  - (2) Sentinel-1 RTC: per field, flag "likely standing water" when VV is well below the field's own dry-season median (e.g. >3 dB drop) and below a scene-Otsu value. Exclude frozen and snow dates, because wet snow also darkens VV.
  - (3) Use Copernicus DEM (cop-dem-glo-30) to derive low spots and flow accumulation, which shows where ponding is plausible.
- Calling something "waterlogging" (saturated soil without open water) is not defensible from these data. Label it "very wet / possible ponding".

### Gaps
- I did not retrieve the McFeeters (1996) and Xu (2006) primary papers in this session. The index formulas are standard but their citations are not URL-verified here.
- I found no Mongolian field-flooding validation.

## 6. Free, browser-callable data access (Planetary Computer STAC, Open-Meteo, CORS)

### Takeaway
Microsoft Planetary Computer serves Sentinel-1 RTC, Sentinel-1 GRD and ERA5 (era5-pds) STAC collections (confirmed live). Its Data Authentication API issues SAS tokens anonymously, so no account is needed. A browser app can search STAC, fetch a token and read COG windows per field. Open-Meteo offers keyless ERA5-Land soil moisture and soil temperature history plus forecast soil layers, which suits a browser app. Neither service's CORS behaviour or rate limits could be verified directly in this session.

### Cited Findings
- Planetary Computer STAC collections `sentinel-1-rtc`, `sentinel-1-grd` and `era5-pds` are served by the live API. sentinel-1-rtc is derived from ESA GRD. era5-pds was "converted to Zarr by Planet OS". — [PC STAC sentinel-1-rtc](https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-1-rtc); [PC STAC sentinel-1-grd](https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-1-grd); [PC STAC era5-pds](https://planetarycomputer.microsoft.com/api/stac/v1/collections/era5-pds); [PC Sentinel-1 group](https://planetarycomputer.microsoft.com/dataset/group/sentinel-1)
- **Conflict:** the sentinel-1-rtc collection's access note says a Planetary Computer account is required for SAS tokens. The PC SAS docs say "anyone can get a token from our Data Authentication API… you don't have to be a registered Planetary Computer user". Tokens come from `GET https://planetarycomputer.microsoft.com/api/sas/v1/token/{collection}`. Rate limiting applies in some cases. Registered users with a subscription key reportedly get more favourable limits (secondary source). — [PC SAS docs](https://planetarycomputer.microsoft.com/docs/concepts/sas); [easystac source](https://easystac.readthedocs.io/en/latest/_modules/easystac/planetary.html); [search summary of sentinel-1-rtc collection](https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-1-rtc)
- The Planetary Computer Hub (JupyterHub) was retired on 6 June 2024. This concerned compute, not data. — [GitHub discussion #347](https://github.com/microsoft/PlanetaryComputer/discussions/347)
- Microsoft Planetary Computer **Pro** (GeoCatalog) requires Azure/Entra ID and is a different product. — [MS Learn: collection SAS token](https://learn.microsoft.com/en-us/azure/planetary-computer/get-collection-sas-token)
- Alternative Sentinel-1 RTC sources: OPERA RTC-S1 (Earth Engine: needs an account) and AWS "sentinel-1-rtc-indigo". — [GEE OPERA RTC](https://developers.google.com/earth-engine/datasets/catalog/OPERA_RTC_L2_V1_S1?authuser=5); [AWS Open Data](https://registry.opendata.aws/sentinel-1-rtc-indigo/)
- Open-Meteo archive endpoint `/v1/archive` uses ERA5-Land (~10 km) for single locations, including soil moisture and soil temperature. — [Open-Meteo historical API](https://open-meteo.com/en/docs/historical-weather-api) (snippet)

### Inferences
- Minimal browser stack:
  - STAC search on PC for `sentinel-2-l2a` and `sentinel-1-rtc` by field bbox.
  - Anonymous SAS token per collection, then geotiff.js windowed COG reads for the field polygon.
  - Compute NDVI/NDMI/MNDWI/OPTRAM and the S1 VV relative wetness client-side.
  - Get soil moisture/temperature, ET0 and precipitation from Open-Meteo for the field centroid.
- Update cadence a user can expect:
  - Sentinel-2 ≈ every 5 days, cloud-limited.
  - Sentinel-1 ≈ every 6–12 days per field.
  - Open-Meteo hourly to daily.
  - Landsat-based thermal TCI ≈ every 8–16 days.
- Static layers: cop-dem-glo-30 (terrain and ponding), esa-worldcover / io-lulc (cropland mask).

### Gaps (unverified in this session; check before building)
- I did not confirm that these PC collections are live in late 2026: `sentinel-2-l2a`, `landsat-c2-l2`, `hls` (including any newer "hls2" naming), `cop-dem-glo-30`, `esa-worldcover`, `io-lulc`. They are standard in the PC catalog from background knowledge, but this session did not open their pages. Also not verified: the temporal extent and update status of `era5-pds` (the Planet OS conversion may have stopped updating), and whether PC sentinel-1-rtc still ingests new S1C/S1D scenes over Mongolia.
- CORS headers for PC STAC, the SAS API, the blob storage and Open-Meteo were not tested from this environment (open-meteo.com was not reachable).
- From background knowledge only (unverified): Open-Meteo forecast soil variables are named like `soil_moisture_0_to_1cm`, `_1_to_3cm`, `_3_to_9cm`, `_9_to_27cm`, `_27_to_81cm` (GFS/ICON-type layers). They differ from ERA5-Land's 0–7/7–28/28–100(/100–289) cm layers. Open-Meteo is free without a key for non-commercial use, with daily request caps. A **commercial farmer tool would need a paid Open-Meteo plan**. Verify this on open-meteo.com before relying on it.
