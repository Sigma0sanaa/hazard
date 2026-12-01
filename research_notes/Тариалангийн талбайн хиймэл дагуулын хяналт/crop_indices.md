# Sentinel-2 spectral indices for field-level crop condition monitoring (spring wheat, potato, rapeseed, fodder; semi-arid short-season continental climate like Mongolia), plus verification of lecture-deck formulas

Research date: 2026-12-01. Method: web search only. Direct page fetches were blocked in this session for sentinel.esa.int, indexdatabase.de, nbviewer.org, en.wikipedia.org and pmc.ncbi.nlm.nih.gov (DNS outside the allowed network). Many citations below therefore rest on search-engine extracts of those pages, not full-text reads; this is flagged where it matters. Claims marked **[training knowledge, not verified this session]** have no URL and belong to the gaps; they are included only so the report writer knows what still needs checking.

---

## Q1. Which indices are validated for crop vigour, biomass, chlorophyll and canopy water with Sentinel-2? Which saturate at high LAI, and which work at low cover early in the season? What should a farmer tool show (4–6 indices, exact L2A formulas)?

### Takeaway
A small set covers the season. Show **MSAVI2** early (sparse cover, bright semi-arid soil), **NDVI** as the familiar general vigour layer, **NDRE (B8A/B5) or CIred-edge** mid-to-late season (chlorophyll/N, less saturation), and **NDMI (B8A/B11)** for canopy water/drought stress. Optionally add **CIgreen/GNDVI** (10 m chlorophyll proxy) or **MTCI**. NDVI and the red/red-edge-1 bands saturate around LAI ≈ 3. Red-edge indices built on B6/B7/B8A stay sensitive at higher LAI. Red-edge indices are 20 m, so on small fields they carry fewer pixels than 10 m NDVI.

### Cited Findings
**Peer-reviewed comparisons**
- Clevers & Gitelson (2013), *Int. J. Applied Earth Observation & Geoinformation* 23:344–351 (DOI 10.1016/j.jag.2012.10.008). Using in-situ crop and grass data from four test sites with spectroradiometer measurements, they found the **red-edge chlorophyll index (CIred-edge), green chlorophyll index (CIgreen) and MTCI performed best**. These were accurate, *linear* estimators of canopy chlorophyll and N content. The Sentinel-2 bands near **705 nm and 740 nm** were described as critical for the red-edge index, and S2's 20 m resolution was highlighted as making the red-edge bands useful for agriculture. The paper predates launch and used planned band positions. — [WUR record](https://research.wur.nl/en/publications/remote-estimation-of-crop-and-grass-chlorophyll-and-nitrogen-cont); [AGRIS record](https://agris.fao.org/search/en/records/65e0189263b8185d9cb15ac2) (abstract only; full text not accessed)
- Frampton, Dash, Watmough & Milton (2013), *ISPRS J. Photogrammetry & Remote Sensing* 82:83–92 (DOI 10.1016/j.isprsjprs.2013.04.007). Using simulated MSI data from CASI airborne imagery and 35 field sampling units at Barrax, Spain, they introduced **IRECI** and **S2REP**. Significant relationships with canopy chlorophyll content and LAI were found with **IRECI or NDVI**. S2REP and MTCI were also assessed (the abstract extract was truncated). Their table gives MTCI = (NIR − RE)/(RE − R). — [Southampton ePrints full PDF](https://eprints.soton.ac.uk/351485/1/1-s2.0-S092427161300107X-main.pdf__tid%253D9798395a-3fda-11e4-939a-00000aab0f02%2526acdnat%253D1411117060_4a8f1d6f0715b414794f330268ed9b38); [record](https://eprints.soton.ac.uk/351485) (seen through a search extract; the table text was garbled)
- Frampton's PhD thesis describes a "Soil Discrimination Index" flag "to enhance the robustness of the MTCI at low canopy covers". **MTCI is therefore known to be unreliable at low cover, i.e. early season.** — [Frampton PhD 2014, Southampton](https://eprints.soton.ac.uk/375212/1/Frampton_20PhD_202014_20v10.pdf)
- Delegido et al. (2011), *Sensors* 11:7063, "Evaluation of Sentinel-2 Red-Edge Bands for Empirical Estimation of Green LAI and Chlorophyll Content" (proposes NDI45 = (B5 − B4)/(B5 + B4)). — [DOI 10.3390/s110707063](https://www.doi.org/10.3390/S110707063); [PMC3231680](https://pmc.ncbi.nlm.nih.gov/articles/PMC3231680/) (the fetch was blocked, so its specific results were not verified this session)
- **Wheat and potato:** Herrmann, Karnieli et al., "Ground level LAI assessment of wheat and potato crops by Sentinel-2 bands": "The REIP was found to be a significantly better predictor than NDVI for wheat." — [ResearchGate PDF](https://researchgate.net/profile/Arnon-Karnieli/publication/285987056_Ground_level_LAI_assessment_of_wheat_And_potatoe_crops_by_Sentinel-2_bands/links/5aa3b4f90f7e9badd9a8249c/Ground-level-LAI-assesment-of-wheat-and-potaote-crops-by-sentinel-2-bands.pdf)
- **Band-level saturation** (cotton and tomato, not wheat). S2 bands **1, 2, 3, 4, 5, 11 and 12 saturated at LAI ≈ 3**, while **bands 6, 7, 8, 8A and 9 did not saturate** at high LAI. **B8A was more accurate for LAI than B8**, and **B5 performed worst of the red-edge bands**. — [Springer, Spatial Information Research, DOI 10.1007/s41324-020-00339-5](https://link.springer.com/content/pdf/10.1007/s41324-020-00339-5.pdf)
- NDVI "saturates when LAI exceeds 3" in dense canopies. — [Univ. of Southampton ePrints 418574](https://eprints.soton.ac.uk/418574) (seen through a search extract)
- Red-edge light is absorbed less strongly than red, so it penetrates deeper into the canopy and saturates less. — [USPTO patent 10779476](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10779476) (vendor patent text, so secondary)
- **Disagreement to flag:** Delegido's NDI45 and the classic NDRE often use **B5** (705 nm). The cotton/tomato study above found B5 itself saturates at LAI ≈ 3 and is the weakest red-edge band. An "NDRE" built from B5 therefore saturates sooner than CIred-edge built from B7/B5 or than indices using B6/B7. Neither study covers wheat, so it is unresolved which matters more for the target crops.

**Formulas (sources found this session)**
- **MSAVI2** (Qi et al. 1994), closed form: MSAVI2 = ½·[2·NIR + 1 − √((2·NIR + 1)² − 8·(NIR − Red))]. It needs no soil-line or L parameter. — [SeaDAS MSAVI2 algorithm spec](https://seadas.gsfc.nasa.gov/help-9.2.0/msavi2/Msavi2AlgorithmSpecification.html)
- **EVI2** (Jiang, Huete, Didan & Miura 2008, *RSE* 112(10), DOI 10.1016/j.rse.2008.06.006). EVI and EVI2 differ insignificantly (±0.02) when atmospheric effects are small. — [Huete EVI2 paper PDF](https://measures.arizona.edu/documents/dataviewer/EVI2_Paper_Huete.pdf); [MODIS abstract](https://modis.gsfc.nasa.gov/sci_team/pubs/abstract.php?id=01496). **Source disagreement:** a search extract of the Index DataBase gives EVI2 = 2.4(NIR − Red)/(NIR + Red + 1) — [indexdatabase EVI2](https://www.indexdatabase.de/db/i-single.php?id=237). The widely used Jiang 2008 form is 2.5·(NIR − Red)/(NIR + 2.4·Red + 1) **[training knowledge; this exact form was not shown in the retrieved text]**. The original paper governs, so check it before implementing.
- MTCI = (NIR − RE)/(RE − R), as in the Frampton 2013 table — [Frampton 2013 PDF](https://eprints.soton.ac.uk/351485/1/1-s2.0-S092427161300107X-main.pdf__tid%253D9798395a-3fda-11e4-939a-00000aab0f02%2526acdnat%253D1411117060_4a8f1d6f0715b414794f330268ed9b38)

**Sentinel-2 bands needed (ESA spectral table, via search extract)**
- B5 red-edge-1: centre ≈ 704.1 nm (S2A) / 703.8 nm (S2B), bandwidth 14–15 nm. B8 NIR: 832.8 / 832.9 nm, about 105 nm wide. B8A narrow NIR: 864.7 / 864.0 nm, 21 nm wide. B11 SWIR-1: 1613.7 / 1610.4 nm, 90–94 nm wide. The often-quoted "842/865/1610/705 nm" are nominal labels. — [ESA S2 MSI spectral resolution](https://sentinel.esa.int/web/sentinel/user-guides/sentinel-2-msi/resolutions/spectral); [EOPF S2 MSI docs](https://s2.pages.eopf.copernicus.eu/pdfs-adfs/MSI)

**Mongolia and similar climates**
- Darkhan-144 spring wheat, Nart Research Center, Bornuur soum (Tuv), 2019 season: NDVI and NDWI from Sentinel-2 were used to assess growth and moisture. — [Mongolian Geoscientist (mongoliajol)](https://www.mongoliajol.info/index.php/MGS/article/view/3957); also Gansukh et al. 2020, Sentinel-1 + Sentinel-2 time series May–Sep 2019, same soum — [ISPRS Archives XLIII-B3-2020-989](https://isprs-archives.copernicus.org/articles/XLIII-B3-2020/989/2020/)
- Boldbaatar (2022), GRÓ Land Restoration Training Programme final project: NDVI, NDMI and LAI from Sentinel-2 versus 2017 field data and crop yield, Ugtaaltsaidam soum. — [GRÓ PDF](https://www.grocentre.is/static/gro/publication/1095/document/boldbaatar2022.pdf)
- Tuvdendorj et al. (2019), *Remote Sensing*: "Determination of appropriate remote sensing indices for spring wheat yield estimation in Mongolia". The sensor may be MODIS rather than S2; this was not verified. — [MDPI Agronomy/RS search result](https://www.mdpi.com/2073-4395/10/11/1842) (the search returned this listing; the exact URL mapping was not verified)
- Mongolian hayfield (fodder) yield with Sentinel-2A: NDVI had the strongest correlation with yield (r = 0.89, R² = 0.78). — [J. Agribusiness & Rural Development 2026](https://reference-global.com/article/10.17306/j.jard.2026.2.00013r1)
- Navarre, Spain: field-level wheat grain yield from Sentinel-2 reached R² 0.83. The best date and growth stage must be determined per field. — [Univ. Barcelona deposit](https://diposit.ub.edu/dspace/bitstream/2445/174419/1/703107.pdf); systematic review of S2 for yield estimation — [arXiv 2603.23779](https://arxiv.org/pdf/2603.23779)

### Inferences
**Recommended set for a farmer-facing tool** (S2 L2A, reflectance ρ = (DN + BOA_ADD_OFFSET)/10000; see Q2):

| # | Index | S2 L2A formula | Res. | What it measures | Valid / typical range | Main failure modes |
|---|---|---|---|---|---|---|
| 1 | NDVI | (B8 − B4)/(B8 + B4) | 10 m | Green cover / general vigour | −1…1; crops roughly 0.2–0.9 | Saturates at LAI > ~3 (Southampton; B4 saturates at LAI ≈ 3 per Springer 2020). Inflated by soil and moisture brightness early in the season. Cloud, haze and shadow lower it. |
| 2 | MSAVI2 | ½·[2·B8 + 1 − √((2·B8 + 1)² − 8·(B8 − B4))] | 10 m | Vigour at low cover; soil-adjusted | about −1…1 | Less sensitive at high cover. Needs true reflectance, because the "+1" term breaks on raw DN. |
| 3 | NDRE (or CIred-edge) | NDRE = (B8A − B5)/(B8A + B5); CIred-edge = B7/B5 − 1 (Clevers & Gitelson used ~783/705 nm **[band mapping from training knowledge]**) | 20 m | Canopy chlorophyll / N status, mid-to-late season | NDRE −1…1; CIred-edge 0…unbounded, linear | B5 saturates around LAI 3 (Springer 2020), so CIred-edge or B6/B7 variants hold up better. Noisy at low cover. 20 m pixels mix at field edges. |
| 4 | NDMI (= Gao NDWI) | (B8A − B11)/(B8A + B11) | 20 m | Canopy water content / drought stress | −1…1 | Strongly affected by soil moisture and bare soil early in the season. Not comparable across very different canopy covers. |
| 5 (opt.) | CIgreen or GNDVI | CIgreen = B8/B3 − 1 (or B8A/B3 − 1); GNDVI = (B8 − B3)/(B8 + B3) | 10 m | Chlorophyll proxy at 10 m (CIgreen is validated by Clevers & Gitelson 2013) | CIgreen 0…unbounded | Less specific than red-edge. Haze affects the green band. |
| 6 (opt.) | MTCI | (B6 − B5)/(B5 − B4) | 20 m | Canopy chlorophyll | Unbounded; unstable when B5 ≈ B4 | Fails at low cover (Frampton's thesis needed a soil flag). Division blow-ups. |

- B8A rather than B8 is used for NDRE and NDMI so that all bands in the index are 20 m and spectrally narrow. B8A also outperformed B8 for LAI in the Springer 2020 study.
- Semi-arid Mongolian fields have sparse early cover and bright, dry soils. MSAVI2 should therefore be the default view until canopy closure (about tillering/stem elongation in wheat). This matches OneSoil's guidance in Q4.
- Rapeseed: yellow flowering raises visible reflectance and depresses NDVI temporarily. Potato: row structure and hilling give strong soil exposure until rows close. **[Training knowledge, not verified this session.]** The tool should not report the flowering-period NDVI dip in rapeseed as stress.
- Cloud and shadow: mask with the L2A Scene Classification Layer (SCL: 3 = cloud shadow, 8/9 = cloud medium/high probability, 10 = thin cirrus, 11 = snow) **[training knowledge, not verified this session]**. Unmasked haze and shadow lower NDVI and NDRE and can look like crop stress.

### Gaps
- Could not access full texts of Delegido 2011, Frampton 2013 or Clevers & Gitelson 2013, so no R² or RMSE values are given here.
- No wheat-, potato- or rapeseed-specific Sentinel-2 study comparing NDRE, CIred-edge, MTCI and NDVI saturation thresholds was retrieved. The band-saturation evidence comes from cotton and tomato.
- No Mongolian, Kazakh or Canadian-prairie study was found that reports validated Sentinel-2 index-to-yield models with accuracy metrics for spring wheat. Tuvdendorj 2019 and Boldbaatar 2022 are the closest; their numbers were not extracted.
- NDMI source paper (Gao 1996) and Gitelson's CIred-edge original band specification were not fetched.

---

## Q2. Exact Sentinel-2 L2A band assignments, scale factor, and the PB 04.00 offset (−1000). How does Microsoft Planetary Computer expose it?

### Takeaway
Since **Processing Baseline 04.00 (operational 25 January 2022)**, L2A DNs carry an additive offset. BOA reflectance = (DN + BOA_ADD_OFFSET)/QUANTIFICATION_VALUE, with BOA_ADD_OFFSET = −1000 and QUANTIFICATION_VALUE = 10000. Indices computed from raw DN without removing the offset are biased: NDVI is badly underestimated, and EVI2 and MSAVI2 are wrong. Planetary Computer serves the data **un-harmonised**. Its own example notebook subtracts the offset using a **date** cutoff, while Copernicus says the **processing baseline** governs. This disagreement matters for reprocessed archive scenes.

### Cited Findings
- ESA technical guide: "Starting with the PB 04.00 (25th January 2022), the dynamic range of the Level-2A products is shifted by a band-dependent constant: BOA_ADD_OFFSET", and L2A_BOA = (L2A_DN + BOA_ADD_OFFSET)/QUANTIFICATION_VALUE. — [ESA Level-2A Algorithms and Products](https://sentinel.esa.int/web/sentinel/technical-guides/sentinel-2-msi/level-2a-algorithms-products) (search extract; direct fetch blocked)
- ESA STEP forum announcement: the L1C and L2A offset is −1000 (L1B −100) and is fixed. In L2A it is read from the `BOA_ADD_OFFSET_VALUES_LIST` metadata field. — [STEP forum: Introduction of additional radiometric offset in PB04.00](https://forum.step.esa.int/t/info-introduction-of-additional-radiometric-offset-in-pb04-00-products/35431)
- **Minor source disagreement:** ESA's guide calls the offset "band-dependent", but the forum gives a single −1000 for all bands. In practice every band has carried −1000. The metadata list governs, so the code should read it per band rather than hard-code it. A forum user also questioned the parenthesisation in ESA's published formula. — same sources as above
- Google Earth Engine: after 2022-01-25, scenes with PROCESSING_BASELINE '04.00' or above have their DN range shifted by 1000. GEE provides `COPERNICUS/S2_SR_HARMONIZED`, which shifts the data back. — [GEE catalog S2_SR_HARMONIZED](https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED?hl=pl)
- Copernicus Data Space forum: the radiometric offset is determined **by processing baseline, not acquisition date**. — [CDSE forum: Radiometric offset of S2 L2A/L1C](https://forum.dataspace.copernicus.eu/t/radiometric-offset-of-sentinel-2-l2a-l1c-images/3521/2); NDVI mismatch caused by the offset — [CDSE forum: baseline ≥04.00 NDVI mismatch](https://forum.dataspace.copernicus.eu/t/sentinel-2-baseline-04-00-offset-csde-stac-derived-ndvi-doesnt-match-copernicus-browser-ndvi/5417); [CDSE Sentinel-2 L2A Baselines page](https://documentation.dataspace.copernicus.eu/Data/Others/Sentinel2_L2A_baseline.html)
- Microsoft Planetary Computer example notebook "baseline-change": "On January 25th, 2022 the European Space Agency implemented a change to the processing baseline for Sentinel-2 data that affects both L1C and the L2A data hosted by the Planetary Computer". Its `harmonize_to_old` function uses a **cutoff date of 2022-01-25 and an offset of 1000** to shift newer data back to the old scale. — [PC baseline-change notebook](https://nbviewer.org/github/microsoft/PlanetaryComputerExamples/blob/main/datasets/sentinel-2-l2a/baseline-change.ipynb) (search extract; fetch blocked)
- **Disagreement (named):** Planetary Computer's notebook (date-based cutoff) and the CDSE forum (baseline-based) differ. CDSE/ESA governs, because the offset is a property of the processing baseline and ESA's reprocessed archive can carry PB ≥ 04.00/05.00 for pre-2022 acquisitions **[reprocessing detail from training knowledge]**.
- Sentinel Hub exposes a `harmonizeValues` parameter to return data harmonised to the old baseline. — [Planet/Sentinel Hub community](https://community.planet.com/analysis-apis-81/sentinel-2a-and-2b-harmonisation-process-implementation-for-raw-data-4219)
- A date conflict exists: one third-party source gives 29/09/2021 for PB 04.00. ESA, GEE and Planetary Computer all give 25 January 2022 as the operational date. — [Copernicus news: major products upgrade](https://sentinels.copernicus.eu/-/copernicus-sentinel-2-major-products-upgrade-upcoming); [ColHub News00699](https://colhub.copernicus.eu/news/News00699)

### Inferences
- **Worked example of the bias** (arithmetic): true Red = 0.05 and NIR = 0.30, so true NDVI = 0.25/0.35 = **0.714**. Under PB ≥ 04.00 the DNs are 1500 and 4000. Computing NDVI on raw DN gives (4000 − 1500)/(4000 + 1500) = **0.455**. Subtracting 1000 first gives (3000 − 500)/(3000 + 500) = 0.714. The tool must apply ρ = (DN − 1000)/10000 per band, deciding by the item's processing baseline (the STAC property `s2:processing_baseline` on Planetary Computer **[property name from training knowledge; not confirmed this session]**). It should clip ρ < 0 to 0 or mask it.
- Band assignments for the indices **[standard S2 MSI table; resolutions from training knowledge, wavelengths partly confirmed in Q1]**:
  - 10 m: B2 Blue (~490 nm), B3 Green (~560 nm), B4 Red (~665 nm), B8 NIR (broad, ~833–842 nm).
  - 20 m: B5/B6/B7 red-edge (~705/740/783 nm), B8A narrow NIR (~865 nm), B11 SWIR-1 (~1610 nm), B12 SWIR-2 (~2190 nm), plus SCL.
  - 60 m: B1 coastal aerosol (~443 nm), B9 water vapour (~945 nm). B10 cirrus (~1375 nm) is in L1C only and is not delivered in L2A surface reflectance.

### Gaps
- Could not open the Planetary Computer dataset page or STAC item JSON to confirm whether it publishes `raster:bands` offset/scale metadata or the exact `s2:processing_baseline` field. The fetch returned only the page title.
- ESA SentiWiki (S2 processing) was not fetched directly.

---

## Q3. Verification of lecture-deck formulas against original sources

### Takeaway
Six of the deck's items contain errors. ARVI2 "0.17" is a typo for 1.17. LWCI is missing its full-turgor reference and its signs are wrong. RBNDVI has the wrong denominator sign. The carbonate index "TIRS2/TIRS2" is identically 1; the original is ASTER B13/B14 and cannot be computed from Sentinel-2. The Tasseled Cap set is **Crist & Cicone 1984 Landsat TM** (not "Crist 1985 reflectance"). Its 5th band is SWIR-1 (TM5), not cirrus, and the wetness SWIR-1 coefficient is **−0.7112**, not −0.7712.

### Cited Findings
**ARVI2**
- Index DataBase: ARVI2 = −0.18 + 1.17·((NIR − Red)/(NIR + Red)), listed identically for many sensors (AVNIR, MODIS, HyMap, CASI-2, ALOS). — [indexdatabase ARVI2 id=396](https://www.indexdatabase.de/db/i-single.php?id=396); [ALOS sensor page](https://www.indexdatabase.de/db/s-single.php?id=43); [CASI-2 page](https://www.indexdatabase.de/db/s-single.php?id=167)
- **Verdict:** the deck slide with −0.18 + **1.17**·NDVI is correct per IDB. The slide with **0.17** is a typo. ARVI2 is just a linear rescaling of NDVI, so it adds no information beyond NDVI. It is *not* Kaufman & Tanré's (1992) ARVI, which uses the blue band for atmospheric resistance **[distinction from training knowledge]**. The SNAP ARVI specification documents the Kaufman-Tanré form — [ESA SNAP ARVI spec](https://step.esa.int/main/wp-content/help/versions/10.0.0/snap-toolboxes/eu.esa.opt.opttbx.radiometric.indices.ui/arvi/ArviAlgorithmSpecification.html).

**LWCI (Hunt, Rock & Nobel 1987)**
- Hunt, Rock & Nobel 1987, *RSE* 22:429–435 (DOI 10.1016/0034-4257(87)90094-0). LWCI was derived from the Lambert-Beer law using reflectance at **0.83 µm and 1.6 µm**, "such that LWCI should equal RWC". RWC is the leaf water volume divided by the volume **at full turgor**. — [NASA NTRS 19890023641](https://ntrs.nasa.gov/citations/19890023641)
- Published Landsat form: **LWCI = −log[1 − (TM4 − TM5)] / −log[1 − (TM4_FT − TM5_FT)]**, where FT is the full-turgor (minimum water stress) reflectance. Anazawa et al. took TM4_FT and TM5_FT from the season of minimum water stress, using the maximum-TM4 and minimum-TM5 composites. — [Galvíncio et al. 2017, Rev. Bras. Geogr. Física](https://periodicos.ufpe.br/revistas/rbgfe/article/download/234340/27519/102855); [Anazawa, Saito & Sawada, ACRS 2000](https://a-a-r-s.org/proceeding/ACRS2000/Papers/FR00-6.htm)
- The Index DataBase's own LWCI entry is garbled ("log(1−(NIR−MIDIR)) − log(1−(NIR−MIDIR))", the same term on both sides). — [indexdatabase LWCI id=129](https://www.indexdatabase.de/db/i-single.php?id=129)
- **Verdict:** the deck's "log(1−(NIR−MidIR)) / −log(1−(NIR−MidIR))" evaluates to −1 for every pixel if both terms use the same pixel. It drops the full-turgor reference and the leading minus sign of the numerator. It probably copied the garbled IDB entry. The correct Sentinel-2 adaptation is LWCI = −ln[1 − (B8A − B11)] / −ln[1 − (B8A_FT − B11_FT)], with the FT values taken from a well-watered reference (field or season maximum NIR and minimum SWIR). The log base cancels in the ratio. Hunt also notes the simpler **MSI = R1.6/R0.83** is near-linearly related to RWC — [NASA NTRS](https://ntrs.nasa.gov/citations/19890023641).

**RBNDVI**
- Wang, Huang, Tang & Wang (2007), *Rice Science* 14(3):195–203 (DOI 10.1016/S1672-6308(07)60027-4). Red-Blue NDVI = **(NIR − (Red + Blue)) / (NIR + (Red + Blue))**. — [indexdatabase RBNDVI id=187](https://www.indexdatabase.de/db/i-single.php?id=187); [IDB reference id=617](https://www.indexdatabase.de/db/r-single.php?id=617)
- **Verdict:** the deck's denominator NIR − (RED + BLUE) is wrong; it must be NIR **+** (RED + BLUE). S2 form: (B8 − (B4 + B2))/(B8 + (B4 + B2)), all 10 m. The index was developed for rice LAI, not validated for wheat.

**Carbonate index**
- Ninomiya: CI = **ASTER Band13 / Band14**. Calcite and dolomite have an emissivity absorption feature in ASTER TIR band 14. — [Arxiv 1107.3499 (ASTER indices, Tibetan Plateau)](https://arxiv.org/pdf/1107.3499); [Ninomiya, J. Remote Sensing Soc. Japan](https://www.jstage.jst.go.jp/article/rssj1981/22/1/22_1_50/_article/-char/en); [indexdatabase Carbonate id=6](https://www.indexdatabase.de/db/i-single.php?id=6)
- **Verdict:** the deck's "TIRS2/TIRS2" equals 1 for every pixel. The original is ASTER B13/B14 (thermal emissivity). Landsat-8/9 TIRS has only two thermal bands (B10, B11) that do not match ASTER 13/14 **[band detail from training knowledge]**. It is a geology index, irrelevant to crop condition, and **cannot be computed from Sentinel-2**.

**DVI**
- Standard DVI = NIR − Red, which on S2 is B8 − B4 in reflectance. It is unbounded and depends on illumination and on the offset/scale (Q2). **[Training knowledge; the deck's exact DVI was not supplied, and no source was fetched this session.]**

**Tasseled Cap**
- Index DataBase entry for **Crist & Cicone (1984)**, "A Physically-Based Transformation of Thematic Mapper Data — The TM Tasseled Cap", IEEE TGRS GE-22(3):256–263 (DOI 10.1109/TGRS.1984.350619):
  - Brightness = 0.3037, 0.2793, 0.4743, 0.5585, 0.5082, 0.1863
  - Wetness = 0.1509, 0.1973, 0.3279, 0.3406, **−0.7112**, −0.4572
  - The 5th and 6th terms are the 1550–1750 nm (TM5, SWIR-1) and 2080–2350 nm (TM7, SWIR-2) bands.
  
  — [indexdatabase reference id=723](https://www.indexdatabase.de/db/r-single.php?id=723) (search extract; the paper's own Table II was not seen)
- Landsat 8 OLI (**Baig, Zhang, Shuai & Tong 2014**, *Remote Sensing Letters* 5(5):423–431, DOI 10.1080/2150704X.2014.915434), at-satellite (TOA) reflectance, OLI bands 2–7:
  - Brightness 0.3029, 0.2786, 0.4733, 0.5599, 0.508, 0.1872
  - Greenness −0.2941, −0.243, −0.5424, 0.7276, 0.0713, −0.1608
  - Wetness 0.1511, 0.1973, 0.3283, 0.3407, −0.7117, −0.4559
  
  — [celoyd gist "Tasseled Cap with Baig et al. 2014 coefficients"](https://gist.github.com/celoyd/ce36eb5658a599773e13); [Yale YCEO: TC for Landsat 8 OLI](https://yceo.yale.edu/tasseled-cap-transform-landsat-8-oli); [IEEE conference version](https://ieeexplore.ieee.org/document/6946479)
- Sentinel-2: **Shi & Xu (2019)**, "Derivation of Tasseled Cap Transformation Coefficients for Sentinel-2 MSI At-Sensor Reflectance Data", IEEE JSTARS 12(10):4038–4048 (DOI 10.1109/JSTARS.2019.2938388). They used principal-component-based Procrustes (PCP) rotation aligned to Landsat-8 TC axes instead of Gram–Schmidt, trained on 10 synchronous S2/L8 image pairs. PCP gave lower RMSE than GSO, with the largest difference in wetness. — [MODIS sci-team abstract](https://modis.gsfc.nasa.gov/sci_team/pubs/abstract_new.php?id=31373); cited as the preferred S2 set in [Int. J. Digital Earth 2024](https://www.tandfonline.com/doi/10.1080/17538947.2024.2413885)
- **Source disagreement:** a search extract of Wikipedia's TC page lists the 0.3037… set under "Landsat 8/9". That is a mislabel: IDB attributes it to Crist & Cicone 1984 TM, and Baig's OLI values differ slightly. — [Wikipedia: Tasseled cap transformation](https://en.wikipedia.org/wiki/Tasseled_cap_transformation) (not fetched). The primary paper (Crist & Cicone 1984) governs.

### Inferences
- **TC verdict:**
  - The deck's brightness, greenness and wetness values match **Crist & Cicone 1984 (Landsat TM)**, not Crist 1985. Crist 1985 ("A TM Tasseled Cap equivalent transformation for reflectance factor data", RSE 17:301–306) has different coefficients, e.g. brightness 0.2043, 0.4158, 0.5524, 0.5741, 0.3124, 0.2303 **[training knowledge, not verified this session]**.
  - The deck's "0.5082 (CIRRUS?)" is **TM band 5, SWIR-1 1.55–1.75 µm**. Landsat TM has no cirrus band, and OLI's cirrus band 9 is not used in Baig's TC.
  - The deck's wetness "−0.7712" should be **−0.7112** (Crist & Cicone 1984); Baig's OLI equivalent is −0.7117.
  - The deck's greenness row (−0.2848, −0.2435, −0.5436, 0.7243, 0.0840, −0.1800) agrees with commonly reproduced Crist & Cicone 1984 values **[the greenness row was not shown in the retrieved IDB extract; verify against the paper]**.
- Crist & Cicone 1984 coefficients were derived for TM data, and Baig's for TOA reflectance. Applying either to Sentinel-2 L2A surface reflectance is an approximation. Use Shi & Xu 2019 (at-sensor, i.e. L1C TOA) for S2.

### Gaps
- Shi & Xu 2019 and Nedkov 2017 numeric Sentinel-2 TC coefficient matrices were not retrieved (the full texts were not reachable). They must be copied from the papers before implementing.
- The Crist & Cicone 1984 greenness row and the Crist 1985 reflectance-factor coefficients were not verified against primary text.
- The original ARVI2 source paper (as opposed to IDB) was not identified.

---

## Q4. Which deck indices cannot be computed from Sentinel-2 (thermal bands)? How do farmer-facing tools present indices simply?

### Takeaway
Sentinel-2 MSI has no thermal bands. The carbonate index (ASTER TIR B13/B14) and any LST- or brightness-temperature-based index (e.g. TCI/VHI, TVDI) cannot be computed from S2. LWCI, ARVI2, RBNDVI, DVI and Tasseled Cap (with S2-specific coefficients) can be. Commercial farmer tools show one familiar index colour map per field. They switch index by crop stage (MSAVI early, NDVI mid, NDRE in dense canopy, NDMI for water) and add per-field averages, management zones and view modes.

### Cited Findings
- The carbonate index is defined on ASTER TIR bands 13 and 14 (emissivity). — [Arxiv 1107.3499](https://arxiv.org/pdf/1107.3499)
- OneSoil recommends MSAVI or SMI early in the season because "NDVI might overestimate vegetation when there's still a lot of visible soil". It recommends NDRE and RECI for dense crops at mid-to-late stages. NDVI view modes are Basic, Contrasted, Average and Heterogeneous. — [OneSoil help: how to monitor a field's NDVI](https://help.onesoil.ai/en/articles/5237493-how-to-monitor-a-field-s-ndvi-index)
- EOSDA Crop Monitoring: at early stages bare soil affects NDVI accuracy. The vegetation layer shows each field's average index value with a colour. Precision maps split fields into zones. A "Water Stress" layer is based on NDMI. — [EOSDA Crop Monitoring user guide](https://eos.com/user-guide/crop-monitoring/); [EOSDA NDVI page](https://eos.com/ndvi/); [EOSDA consultants PDF](https://eos.com/wp-content/docs/agriculture-consulting/EOSDA-solutions-for-Farm-Consultants.pdf)
- Best predictive date and growth stage for index–yield relationships vary by field. — [Univ. Barcelona deposit](https://diposit.ub.edu/dspace/bitstream/2445/174419/1/703107.pdf)

### Inferences
- Suggested presentation for the tool. These are design recommendations derived from the above, not sourced facts.
  - (1) Show the default index for the crop stage automatically: MSAVI2 until canopy closure, then NDVI, plus a NDRE/CIred-edge toggle once NDVI > ~0.7.
  - (2) A **"relative to field average"** map: pixel value ÷ field median, binned into 3–5 zones (e.g. < 85 %, 85–95 %, 95–105 %, > 105 %). This hides absolute-value calibration issues and works across crops.
  - (3) **Change since last clear image** (Δ index), with cloud/shadow pixels from SCL masked and flagged.
  - (4) **Anomaly versus the same field in previous seasons**, aligned by day of year or growing-degree days. This requires consistent offset handling across baselines (Q2).
  - (5) A per-field time-series sparkline of the field median.
- The OneSoil "Average/Heterogeneous" and EOSDA zones appear to be relative or clustered views, but their algorithms are undocumented in what was retrieved.

### Gaps
- No public documentation was found on how OneSoil or EOSDA compute zones or field-relative scaling, or on what early-season cutoffs they use.
- No source was found on how farmer tools in Mongolia or Kazakhstan present indices. No Mongolian-language farmer tool was identified.
