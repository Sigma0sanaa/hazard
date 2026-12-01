# Mongolian crop-farming context and personal-data rules for a satellite field-monitoring web tool

Research date: 2026-12-01. Method: web search only. **Direct page fetches were blocked by this session's network policy for legalinfo.mn and www.pwc.com (DNS "ENOTFOUND"). The official Mongolian legal text could not be read in full.** Statements about the law below come from search-result extracts of legalinfo.mn plus secondary law-firm summaries. Before relying on any article number, check it against the official text at legalinfo.mn. That requires allowing legalinfo.mn in the session's network settings.

---

## 1. Crop areas, main crops, main aimags, field sizes

### Takeaway
In 2026 Mongolia sowed about 580 thousand ha. Most of it was spring wheat (~318 thousand ha); fodder crops (~94 thousand ha) and oilseeds, mainly rapeseed (~90 thousand ha), come next. Potatoes and vegetables are each only ~13 thousand ha. Production is concentrated in Selenge, Töv and Bulgan, which together account for about 78% of wheat output per USDA.

### Cited Findings
- **2026 spring sowing (official, Ministry of Food, Agriculture and Light Industry, as reported in the press in 2026):** 580.4 thousand ha in total. Cereals 369.7 thousand ha, of which wheat 317.9 thousand ha. Potato 12.8 thousand ha, vegetables 13.4 thousand ha, fodder crops 94.1 thousand ha, oil crops 90.4 thousand ha. — [MNB, "2026 оны ургацын урьдчилсан баланс гарлаа"](https://www.mnb.mn/i/351212); [ikon.mn](https://ikon.mn/n/3pvz); [news.zindaa.mn](https://news.zindaa.mn/5ckr) (all 2026)
- An earlier preliminary 2026 spring-sowing figure was 530.4 thousand ha. The 580.4 thousand ha figure is the later update. — [MNB](https://www.mnb.mn/i/348862) (2026)
- **2026 harvest balance (preliminary forecast):** cereals 555.3 kt, wheat 497.1 kt (+229.6 kt, +85.8% on 2025), potato 168.2 kt, vegetables 218.4 kt, oil crops 50.4 kt, fodder 201.8 kt. Expected self-sufficiency is 100% for wheat and potato and 68% for vegetables. — [ikon.mn](https://ikon.mn/n/3pvz); [MNB](https://www.mnb.mn/i/351212); [FreshPlaza](https://www.freshplaza.com/article/9867063/mongolia-forecasts-168-2-thousand-tons-of-potatoes-in-2026/) (2026)
- **FAO GIEWS country brief, reference date 18 Sep 2026:** 2026 wheat production officially estimated at ~494,000 t, about 20% above the five-year average. Wheat import requirement for 2026/27 forecast at 140,000 t, well below average. — [FAO GIEWS Mongolia](https://www.fao.org/giews/countrybrief/country.jsp?code=MNG&lang=en). Conflict: the search-tool summary also reported a headline saying "well below average in 2026" and called the crop "mostly irrigated". Both conflict with the body figure and with the Ministry's +85.8% figure, and Mongolian wheat is predominantly rainfed. These are probably extraction errors or a stale headline. The Ministry/GIEWS body figure (~494–497 kt, a bumper year) is the consistent reading. Not verified by full-page fetch.
- **2025 was a poor year.** FAO GIEWS (July 2025) put the 2025 wheat area at ~370,000 ha, "average". — [ReliefWeb/GIEWS 18 Jul 2025](https://reliefweb.int/report/mongolia/giews-country-brief-mongolia-18-july-2025). The November 2025 brief said production was "well below average", with 2025/26 imports forecast at 230,000 t. — [FAO GIEWS](https://cb.apps.fao.org/country.jsp?code=MNG). A secondary source citing GIEWS gives 282,000 t for 2025, ~40% below the five-year average, after heat and dryness. This figure was not confirmed in primary FAO text. The Ministry's 2026 figure (497.1 kt = 2025 + 229.6 kt) implies 2025 ≈ 267.5 kt, which is consistent in magnitude.
- Flour retail prices reached records between March 2025 and January 2026 after the reduced 2025 harvest. — [FAO GIEWS](https://cb.apps.fao.org/country.jsp?code=MNG) (2026)
- **Regional concentration (USDA FAS Crop Explorer, 2023–2025 production shares):** Selenge 48%, Töv 20%, Bulgan 10% of national wheat, about 78% combined. — [USDA IPAD Wheat Explorer – Mongolia](https://ipad.fas.usda.gov/Cropexplorer/Cropview/comm_chartview.aspx?cropid=0410000&regionid=che&nationalGraph=False&cntryid=MNG&sel_year=2025&startRow=11&fctypeid=19&fcattributeid=10)
- Darkhan-Uul and Selenge produced about 42% of national wheat in 2018. — [Tuvdendorj et al. 2022, Remote Sensing 14(8):1830](https://www.mdpi.com/2072-4292/14/8/1830)
- A Sentinel-2 monitoring study covered 304,000 ha of agricultural land in 17 soums of Selenge and 36,000 ha in 3 soums of Darkhan-Uul. — [Lkhamjav et al., ISPRS Archives XLVIII-1-W2-2023](https://isprs-archives.copernicus.org/articles/XLVIII-1-W2-2023/451/2023/) (2023)
- Agriculture as a whole (mostly livestock) is >10% of GDP and employs about one-third of the labour force. This is a secondary source. — [Wikipedia, Agriculture in Mongolia](https://en.wikipedia.org/wiki/Agriculture_in_Mongolia)

### Inferences
- A tool's core target is rainfed spring wheat in Selenge, Töv, Bulgan and Darkhan-Uul. Rapeseed and fodder are secondary classes. Potato and vegetables are small, often irrigated plots, so 10 m Sentinel-2 pixels may be marginal for small vegetable fields.
- Production swings sharply between years (2025 ≈ 270–280 kt, 2026 ≈ 495 kt), which shows the value of in-season stress monitoring.

### Gaps
- No NSO (1212.mn) aimag-level sown-area table for 2025/2026 was retrieved. Web fetch was blocked and search did not surface it. Figures for Khentii, Dornod and Darkhan-Uul by aimag are missing.
- **Typical field sizes:** no source with statistics was found. Mongolian cropping is known to be dominated by large mechanised farms on former state-farm blocks, but no figure (e.g., median field ha) was found. Leave as a gap.

---

## 2. Crop calendar, stresses and the fallow system

### Takeaway
Spring wheat is sown in early to mid May, grows mainly June–August, and is harvested in September. Accuracy of satellite crop classification rises sharply from late July to mid-September. Drought and heat are the dominant yield drivers. About half of arable land is traditionally in bare (summer) fallow each year, which strongly affects any NDVI-based cropland/“crop failure” logic.

### Cited Findings
- Sowing is in early May, the main vegetative period is June–August, and harvest is generally in September. Drought years with low yields were 2000–2002, 2005, 2006, 2015 and 2017. — [Determination of Appropriate Remote Sensing Indices for Spring Wheat Yield Estimation in Mongolia, Remote Sensing 11(21):2568, 2019](https://doi.org/10.3390/rs11212568)
- Severe droughts in 2015 and 2017 forced large wheat imports. — [FAO GIEWS Mongolia](https://www.fao.org/giews/countrybrief/country.jsp?code=MNG&lang=en)
- In 2025 a severe drought affected nearly 30% of the territory and caused substantial harvest losses (Mongolian agriculture official). Mid-2025 crop-monitor reports noted drier-than-normal conditions and abnormal heat. — [Global Crop Monitor Sept 2025](https://www.cropmonitor.org/global-crop-monitor-202509); [AllAboutFeed](https://live.allaboutfeed.net/market/market-trends/mongolia-faces-looming-livestock-feed-crisis/)
- Harvest is sometimes delayed into cold weather (secondary news report). This points to rain or snow at harvest as a risk. — [UkrAgroConsult](https://ukragroconsult.com/en/news/the-harvest-in-mongolia-was-delayed-until-the-cold-weather-began/)
- Strong spring winds come before the summer rains, causing high evaporation and soil erosion on cultivated land. — [World Bank Report 13882-MOG, Mongolia Prospects for Wheat Production, 12 Jun 1995](https://documents1.worldbank.org/curated/en/115771468761408151/txt/multi-page.txt)
- **Fallow:** the common practice is to fallow one year in two (~50%) (Conservation Agriculture in Mongolia). The World Bank in 1995 said fallow every other year was becoming standard practice in all wheat-growing areas. Conservation agriculture (no-till) gives higher yields and strongly reduces cost and wind erosion. — [ResearchGate: Conservation Agriculture in Mongolia](https://www.researchgate.net/publication/228492873_Conservation_Agriculture_in_Mongolia); [World Bank 1995](https://documents1.worldbank.org/curated/en/115771468761408151/txt/multi-page.txt)
- In Inner Mongolia (China, a neighbouring analogue, not Mongolia itself) drought, dry-hot winds and frost are increasing and overlapping under warming, and frost mainly threatens spring wheat at the seedling stage. — [Atmosphere 17(7):682](https://doi.org/10.3390/atmos17070682)
- The best Sentinel-2 crop map in northern Mongolia used day of year 150–260 (~late May to mid-September). Accuracy rose quickly from late July to mid-September and then levelled off. — [Tuvdendorj et al. 2022](https://www.mdpi.com/2072-4292/14/8/1830)

### Inferences
- **Effect on remote sensing:** with ~50% bare fallow, a field showing low NDVI all season may be fallow, not failed. A tool should hold a fallow/crop flag per field per year (e.g., via a bare-soil index, as Lkhamjav et al. used, or by alternating-year history). Otherwise it will raise false drought alerts.
- Useful alert windows: emergence (late May–June), the drought/heat-sensitive heading period (roughly July), and harvest (September). Spring wind erosion matters in bare fields in April–May.
- Hail and frost are mentioned in general sources, but no Mongolia-specific quantitative source was retrieved.

### Gaps
- No Mongolia-specific source with dates for heading and frost-risk windows, or with hail frequency, was retrieved. The IRIMHE/NAMEM agromet calendar was not accessible.
- The current fallow share (2020s) is not confirmed. The ~50% figure comes from older literature, and no-till/chemical fallow adoption may have changed it.

---

## 3. Mongolian satellite crop-monitoring research, indices and validation

### Takeaway
Mongolian and Mongolia-focused studies have used MODIS (yield/drought indices), Landsat 8 (NDVI/SAVI vs yield) and Sentinel-1/2 (crop type, bare soil, wheat growth). The strongest validated result is a Sentinel-2 random-forest crop map: overall accuracy 0.93, wheat F1 0.96, rapeseed F1 0.80. A MODIS yield model captured only about 74% of yield, likely because of 1 km pixel versus field scale mismatch.

### Cited Findings
- **MODIS yield/drought (2019):** 1 km daily MODIS. Nine indices including NDVI, NDWI, VCI, VHI and other drought indices. Validated against station yield records from eight northern Mongolian agrometeorological stations, 2000–2017. The model estimated about 74% of actual yield. The authors blame the mismatch between 1 km pixels and station yields. — [Remote Sensing 11(21):2568](https://doi.org/10.3390/rs11212568)
- **Sentinel-1/2 crop type (2022):** Tuvdendorj et al., Darkhan and Selenge. Random forest on Google Earth Engine, 10-day composites with smoothing, target 10 m map. Sentinel-2 alone (OA 0.93, kappa 0.78) beat Sentinel-1 alone and S1+S2 (OA 0.92). F1 was 0.96 for spring wheat and 0.80 for rapeseed. — [MDPI](https://www.mdpi.com/2072-4292/14/8/1830); [review report](https://www.mdpi.com/2072-4292/14/8/1830/review_report)
- **Sentinel-2 bare soil index for agricultural land monitoring (2023):** Lkhamjav et al., 17 soums of Selenge and 3 of Darkhan-Uul. — [ISPRS Archives 2023](https://isprs-archives.copernicus.org/articles/XLVIII-1-W2-2023/451/2023/isprs-archives-XLVIII-1-W2-2023-451-2023.pdf)
- **Landsat 8/Sentinel-2 wheat yield (2022):** NDVI and SAVI from August 2020 (Landsat 8) plus Sentinel-2 imagery of 18–20 Aug 2020, related to wheat yield in Selenge and Töv. Validated at 324 sample plots. — [ACRS 2022 paper 173](https://acrs-aars.org/proceeding/ACRS2022/ACRS22_173.pdf)
- **Long-term cultivated-land change, Selenge River Basin, 1990–2023:** Landsat and Sentinel on Google Earth Engine. — [Remote Sensing 17(12):1970, 2025](https://www.mdpi.com/2072-4292/17/12/1970/html)
- **Mongolian University of Life Sciences:** spring wheat growth monitoring with Sentinel-1/2 (NDVI, NDWI) in Bornuur soum, Töv. — [Mongolian Journal (mongoliajol.info)](https://www.mongoliajol.info/index.php/MGS/article/view/3957/3945)
- **IRIMHE/NAMEM** combines ground observations and multiple satellite products on drought, pasture and snow into risk maps (e.g., dzud outlook). Its pasture-drought bulletins report, for example, "58% of territory drought/near-drought" at a given date. — [gogo.mn, NAMEM-sourced items](https://gogo.mn/r/q9422m); [gogo.mn](https://gogo.mn/r/3878k2) (dates not fully confirmed)

### Inferences
- Indices with Mongolian validation precedent are NDVI, SAVI, NDWI, VCI/VHI and a bare soil index. Sentinel-2 at 10 m with an in-season composite from late May to mid-September is the proven configuration. Yield proxies should be computed at field scale, not with MODIS.
- Validated material for MVP alert logic exists only for wheat and rapeseed. Potato, fodder and fallow classes lacked published accuracy in the extracts seen.

### Gaps
- No retrieved study from the Plant Science and Agricultural Research Institute (Darkhan) or the Institute of Geography-Geoecology was confirmed in this session. Full texts were not fetched, so fallow and potato accuracies are unknown.
- No open, field-level Mongolian crop-boundary dataset (labelled crop polygons) was found.

---

## 4. Existing services, data and cadastre

### Takeaway
NAMEM/IRIMHE publishes drought, pasture and dzud products, mostly pasture-oriented. The land agency (ГЗБГЗЗГ) runs the eGazar cadastre and a geoportal, with some data on opendata.gov.mn. No farmer-facing satellite field-monitoring app for crops was found.

### Cited Findings
- The ГЗБГЗЗГ (Agency for Land Administration and Management, Geodesy and Cartography) maintains a cadastral database. Cadastral mapping and registration since 2002 mapped the total agricultural area. — [gazar.gov.mn cadastral database](https://en.gazar.gov.mn/p/kadastryn-medeellijn-san-h-mr-g)
- The agency's open spatial data page lists a geoportal and an online cadastral information system and points to opendata.gov.mn. All approved annual land-management plans are integrated in the eGazar platform. — [gazar.gov.mn Open Spatial Data](https://en.gazar.gov.mn/p/oron-zajn-neelttej-g-gd-l)
- An unofficial third-party tool exposes about 1.37 million current eGazar parcels (farmland, herder camps, urban) by parcel ID, address or coordinates, with land use. It has no owner, title or price data, and open pasture is mostly unparcelled. It describes itself as a copy of public data for research, not a legal record. — [GitHub BumiAtlas/mongolia-land-parcels-mcp](https://github.com/BumiAtlas/mongolia-land-parcels-mcp)
- Mongolia's Unified Open Data Portal (opendata.gov.mn) launched in 2020. — [gazar.gov.mn](https://en.gazar.gov.mn/p/oron-zajn-neelttej-g-gd-l)
- The Law on Crop Production provides for a crop production information database (Art. 23.3), with Ministry oversight. — [FAOLEX mon215051](https://faolex.fao.org/docs/pdf/mon215051.pdf)
- Existing government farmer-facing support includes the "Атар-4" campaign (MNT 147.2 bn in loans to crop farmers). No satellite monitoring was mentioned. — [unuudur.mn](https://www.unuudur.mn/a/283588)
- Herder apps exist ("Малчин" for livestock, pasture and weather; "Нүүдэлчин" for livestock records). No crop-field satellite app was found. — [App Store search results](https://apps.apple.com/us/app/id6747599881)
- USDA FAS and FAO GIEWS run external satellite crop monitoring covering Mongolia (Crop Explorer, GIEWS Earth Observation ASI). — [USDA IPAD](https://ipad.fas.usda.gov/countrysummary/Default.aspx?id=MG); [FAO GIEWS EO](https://cb.apps.fao.org/country.jsp?code=MNG)

### Inferences
- eGazar parcels could serve as candidate field boundaries, letting farmers pick their parcel instead of drawing it. Licence and terms of reuse need checking. A parcel is a legal land unit, not necessarily the cropped field.
- The gap in the market is a field-level, crop-specific, Mongolian-language service. NAMEM's products are pasture and national scale.

### Gaps
- No ADB, FAO or JICA crop-specific satellite or farmer-app projects were confirmed in this session; searches returned nothing specific. No NAMEM crop (not pasture) agromet bulletin URL was confirmed.
- The licence terms of eGazar/geoportal data and whether parcel geometry can be bulk-downloaded were not confirmed.

---

## 5. Personal data and location-data law (for the login feature)

### Takeaway
The Law on Personal Data Protection (Хүний хувийн мэдээлэл хамгаалах тухай хууль, 17 Dec 2021, in force 1 May 2022) is consent-centred. Under Art. 14 (per secondary sources), transfer abroad is allowed only if a law or treaty permits it or the data subject consents, and there is no intra-group exemption. Location and land-holding data are **not** in the "sensitive" list (Art. 4.1.12). A September 2023 ministry regulation requires servers processing **sensitive, biometric or genetic** data to be located in, and accessible only from, Mongolia. A field-monitoring login (name, phone/email, field polygons) is ordinary personal data. It can likely be hosted abroad with explicit, informed consent to the cross-border transfer, but this must be verified against the official text.

### Cited Findings
- **Adoption and scope:** the revised law is dated 17 Dec 2021. It governs collecting, processing, using and securing personal information by individuals, legal entities and NGOs. — [legalinfo.mn lawId=16390288615991](https://legalinfo.mn/mn/detail?lawId=16390288615991) (search extract)
- In force 1 May 2022. It replaced the 1995 Law on Personal Secrets and the 2011 law on information transparency. — [DataGuidance](https://www.dataguidance.com/notes/mongolia-data-protection-overview); [PwC Tax Alert 02/2022](https://www.pwc.com/mn/en/tax_alerts/tax_alert_02_2022.html)
- **Cross-border (Art. 14.1, per secondary sources):** transfer abroad is prohibited unless provided by law or an international treaty of Mongolia, or the data subject consents. PwC notes there is no exemption, so intra-group transfer abroad also counts. — [DLA Piper Data Protection Laws of the World – Mongolia](https://www.dlapiperdataprotection.com/?c=MN&t=law); [Mondaq](https://www.mondaq.com/data-protection/1181270/new-law-on-protection-of-personal-data-in-mongolia). **Conflict:** ksandk describes an "adequate protection or consent" test. — [ksandk](https://ksandk.com/privacy-review/map/mongolia/). DLA Piper, PwC and Mondaq do not mention adequacy, and the statute (legalinfo.mn) governs. The consent-based reading is preferred pending verification.
- **Sensitive data (Art. 4.1.12):** ethnicity/origin, religion and beliefs, health, correspondence, genetic and biometric data, digital-signature private key, criminal record, and sexual and gender orientation. The list was truncated in the extract; DLA Piper also lists race. — [legalinfo.mn extract](https://legalinfo.mn/mn/detail?lawId=16390288615991); [DLA Piper](https://www.dlapiperdataprotection.com/?c=MN&t=law). **Location and land holdings do not appear in the retrieved list.**
- **Regulator and sanctions:** the National Human Rights Commission (ХЭҮК) supervises and can impose administrative fines. Breaches are sanctioned under the Law on Violations or the Criminal Code. — [DLA Piper](https://www.dlapiperdataprotection.com/index.html?c=MN&t=law); [Pandectes](https://pandectes.io/blog/mongolias-data-privacy-law-key-features-and-implications-explained/)
- **Registration:** Greenleaf and Kaldani note registration-type obligations for controllers, without detail. — [SSRN 4239719](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4239719)
- **Localisation for sensitive data:** the Regulation on Technical Requirements for Processing Sensitive, Biometric and Genetic Data (approved by the Ministry of Digital Development and Communications on 11 Sep 2023) requires the server to be located in Mongolia, accessible only from Mongolia, and placed in a dedicated technical room. It also requires SSL, regular backup and synchronisation with the national time server. — [PwC Legal Insight, 24 Feb 2025 (EN)](https://www.pwc.com/mn/en/assets/pdf/legal/legal_insights/legal_insight_feb_24_2025_en.pdf); [PwC MN version](https://www.pwc.com/mn/en/assets/pdf/legal/legal_insights/legal_insight_feb_24_2025_mn.pdf); [DLA Piper Security – Mongolia](https://www.dlapiperdataprotection.com/index.html?t=security&c=MN); [UNECA country profile](https://dtri.uneca.org/v1/uploads/country-profile/mng-country-profile-en.pdf)
- One AI-policy site claims controllers "generally must use Mongolian-based servers" for all personal data. This is non-authoritative and contradicted by the sources above, which limit localisation to sensitive, biometric and genetic data. — [levellers.ai](https://www.levellers.ai/what-is/ai-regulation-mongolia)
- **Amendments and pending law:** a 30 Mar 2023 law declared an amendment to the personal data law invalid; its content was not retrieved. — [legalinfo.mn lawId=16758861545771](https://legalinfo.mn/mn/detail?lawId=16758861545771). A draft "Law on Data" (Өгөгдлийн тухай хууль) was published for comment until 20 Jun 2026 and could change the rules; its status as of Dec 2026 is unknown. — [legalinfo.mn draft](https://legalinfo.mn/storage/uploads/process/202606/file_1780668724029329_17143739132592375.pdf); [legalinfo.mn discussion](https://legalinfo.mn/mn/discussiondetail/17437287308132)
- **Law on Cyber Security (17 Dec 2021):** applies to foreign and foreign-invested entities operating via Mongolian information systems. Organisations with critical information infrastructure must have security audits by the intelligence agency or an authorised party. Only Ministry-registered entities may perform risk assessments and audits. No general data-localisation duty was found in the extracts. — [legalinfo.mn EN translation](https://legalinfo.mn/en/edtl/16531350476261); [Mondaq](https://www.mondaq.com/security/1186842/law-on-cyber-security); [DataGuidance](https://www.dataguidance.com/notes/mongolia-data-protection-overview)
- Sectoral health and finance laws add retention and transfer restrictions. These are not relevant to farm data. — [DataGuidance](https://www.dataguidance.com/notes/mongolia-data-protection-overview)

### Inferences
- **For an MVP login:** collect the minimum (email/phone, name optional). Obtain separate, explicit consent for (a) processing and (b) storage on servers outside Mongolia, if a foreign cloud is used. Do **not** collect anything sensitive, such as facial or biometric login or national-ID scans. Collecting it would trigger the in-Mongolia server rule. Field polygons tied to an account are ordinary personal data, and possibly linked to eGazar parcel ownership. Treat them with consent, purpose limitation and a deletion path.
- A small private web tool is unlikely to be "critical information infrastructure" under the Cyber Security Law. Government or Ministry deployment would change that.

### Gaps
- Not verified against the official text (legalinfo.mn was blocked): exact Art. 14 wording, consent form requirements (written or electronic), breach-notification deadlines, registration with ХЭҮК, DPO/impact-assessment duties, and the full Art. 4.1.12 list.
- The status of the 2026 draft Law on Data and any 2025–2026 amendments was not confirmed.
- To unblock: allow legalinfo.mn and pwc.com in the session's network settings and re-fetch.
