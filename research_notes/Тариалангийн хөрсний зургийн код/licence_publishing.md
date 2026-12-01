# Licensing / legal basis for republishing a Mongolian state cropland soil map on a public website (GitHub Pages)

Research method note (read first): all research was done on 2026-12-01. Direct fetches of the official sites **failed in this research session** because hosts were not resolvable from the sandbox: `legalinfo.mn` and `en.gazar.gov.mn` both failed with ENOTFOUND. Per session rules no further sites were fetched. **Every claim below therefore comes from search-engine snippets or summaries of the cited pages, not from reading the full official texts.** Treat article numbers and quotes as "per snippet" and verify them on legalinfo.mn before relying on them. Snippets came back in Mongolian and English; quotes are paraphrased unless marked.

---

## (a) Mongolian law and policy on the openness of state geospatial and land data

### Takeaway
The default rule in Mongolian law is now openness. The 2021 Law on Public Information Transparency treats public information as open unless a law classifies it as restricted or closed, and it explicitly provides for "open data" with stated terms of use. However, the Law on Geodesy and Cartography gives the land/geodesy agency power to set secrecy grades for digital cartographic data and topographic maps, and printing classified maps needs a special permit. Secondary sources say topographic maps at 1:100 000 and larger scales are state secret. A thematic soil-attribute map of cropland is not, per anything found, itself on the secrets list. The risk lies in the **base geometry**: polygons digitised on classified large-scale topographic bases, plus geodetic control. No public licence (CC BY or similar) for ALAGaC/ГЗБГЗЗГ thematic data was found.

### Cited Findings

**Law on Public Information Transparency (Нийтийн мэдээллийн ил тод байдлын тухай хууль), adopted 2021-12-17, in force 2022-05-01**
- Adopted on 17 Dec 2021. Full text is on legalinfo.mn (lawId=16390263044601) and mirrored on Wikisource and ICNL. — [legalinfo.mn](https://legalinfo.mn/mn/detail?lawId=16390263044601); [ICNL PDF mirror](https://www.icnl.org/wp-content/uploads/legalinfo.mn-%D0%9D%D0%98%D0%99%D0%A2%D0%98%D0%99%D0%9D-%D0%9C%D0%AD%D0%94%D0%AD%D0%AD%D0%9B%D0%9B%D0%98%D0%99%D0%9D-%D0%98%D0%9B-%D0%A2%D0%9E%D0%94-%D0%91%D0%90%D0%99%D0%94%D0%9B%D0%AB%D0%9D-%D0%A2%D0%A3%D0%A5%D0%90%D0%99.pdf); [Wikisource](https://wikisource.org/wiki/%D0%9C%D0%BE%D0%BD%D0%B3%D0%BE%D0%BB_%D0%A3%D0%BB%D1%81%D1%8B%D0%BD_%D0%9D%D0%B8%D0%B9%D1%82%D0%B8%D0%B9%D0%BD_%D0%BC%D1%8D%D0%B4%D1%8D%D1%8D%D0%BB%D0%BB%D0%B8%D0%B9%D0%BD_%D0%B8%D0%BB_%D1%82%D0%BE%D0%B4_%D0%B1%D0%B0%D0%B9%D0%B4%D0%BB%D1%8B%D0%BD_%D1%82%D1%83%D1%85%D0%B0%D0%B9_%D1%85%D1%83%D1%83%D0%BB%D1%8C) (snippet)
- The law classifies public information as open, restricted or closed (нээлттэй / хязгаарлалттай / хаалттай). Information that a law does not designate as closed or restricted is considered open. — [legalinfo.mn](https://legalinfo.mn/mn/detail?lawId=16390263044601) (snippet summary)
- Art. 12.3 (per snippet): open data may be provided for use free of charge or for a fee. It must be easy to access, copy, sort and search, and **its terms of use must be defined** (ашиглах нөхцөлийг тодорхойлсон байх). — [legalinfo.mn](https://legalinfo.mn/mn/detail?lawId=16390263044601) (snippet); the same content appears in Art. 11 of the 2021-02-08 draft: [mongolchamber.mn draft PDF](https://www.mongolchamber.mn/resource/mongolchamber/File/2021/03/01/lkn03l4quxei1j4t/Niitiin-medeelel-law-draft-2021-02-08.pdf)
- The law took effect on the 1st of the month after the news report ("Ирэх сарын 1-нээс … хэрэгжинэ"). — [eguur.mn](https://eguur.mn/302763/) (snippet). Note: the exact in-force date (believed to be 2022-05-01) was not confirmed from the snippet.
- Conflict on headline counts: the digital-development ministry (Dec 2021) said **67** data sets would be made open, while eguur.mn said **68** types of information in five categories. — [mddic.gov.mn Dec 2021 archive](https://mddic.gov.mn/mn/2021/12/); [eguur.mn](https://eguur.mn/302763/)

**Open-data implementing rules, list and portal**
- A secondary source states that Government resolution **No. 200** approved the rules on requirements, **terms of use** and procedure for information holders creating and publishing open data. The resolution number was **not verified** against an official source. — [tungaahui.medium.com](https://tungaahui.medium.com/%D0%BD%D1%8D%D1%8D%D0%BB%D1%82%D1%82%D1%8D%D0%B9-%D3%A9%D0%B3%D3%A9%D0%B3%D0%B4%D0%BB%D0%B8%D0%B9%D0%BD-%D1%88%D0%B0%D0%B0%D1%80%D0%B4%D0%BB%D0%B0%D0%B3%D0%B0-34dc0f0f5d8a) (blog, snippet)
- On 2022-06-15 the Government approved an "Open data list" (Нээлттэй өгөгдлийн жагсаалт) covering 606 data sets from 59 organisations. — same blog source and [burtgel.gov.mn](https://burtgel.gov.mn/post/43924) (snippet)
- The same secondary source says Creative Commons licences can be used and that the National Statistics Office publishes with a **CC BY 4.0** marking. This is an example from the NSO, not the land agency. — [tungaahui.medium.com](https://tungaahui.medium.com/%D0%BD%D1%8D%D1%8D%D0%BB%D1%82%D1%82%D1%8D%D0%B9-%D3%A9%D0%B3%D3%A9%D0%B3%D0%B4%D0%BB%D0%B8%D0%B9%D0%BD-%D1%88%D0%B0%D0%B0%D1%80%D0%B4%D0%BB%D0%B0%D0%B3%D0%B0-34dc0f0f5d8a) (snippet)
- The unified open-data portal was built under the World Bank-financed Smart Government project run by the Cabinet Secretariat. As of 2025-05-19, 53 of 58 obligated organisations (91.3%) had posted 3,091 data sets. — same secondary source (snippet)
- The 2018 World Bank-style Open Data Readiness Assessment found reluctance to exchange data and a "lack of political leadership in developing open data in Mongolia". — [ODRA Mongolia 2018 (smart.gov.mn)](https://smart.gov.mn/storage/brochures/pdfs/01KJPS6AF4K9WR7DA7Q1AAN8Y9.pdf) (snippet)
- An English search found **no licence or terms-of-use page for opendata.gov.mn**. — search on 2026-12-01; no result

**Law on Geodesy and Cartography (Геодези, зураг зүйн тухай хууль)**
- The base law dates from **1997** (legalinfo.mn lawId=222). One amendment of 2022-04-22 concerns approval of administrative-boundary maps at 1:25 000 and larger. Legalinfo shows an amendment dated 2023-11-10. — [legalinfo.mn lawId=222](https://legalinfo.mn/mn/detail?lawId=222) (snippet)
- A **revised edition (шинэчилсэн найруулга)** (6 chapters, 32 articles) was submitted to parliament on **2022-10-12** and approved for discussion on **2022-12-08**. Among other things it separates defence from civil geodesy/cartography and routes maps through the NSDI system. **I could not confirm whether the revised edition was finally adopted** or when it took effect. — [montsame.mn](https://www.montsame.mn/mn/read/305815); [barilga.mn](https://www.barilga.mn/n/23370/); [lawforum.parliament.mn project 333](https://lawforum.parliament.mn/project/333/) (snippets)
- The revised-edition text (greensoft mirror, status unclear) declares the state geodesy/cartography unified fund to be **state property**. It also obliges the geodesy authority to **publish the metadata** of the fund. — [greensoft.mn PDF "Geodesy huuli_Shinechilsen nairuulga"](https://cdn.greensoft.mn/uploads/users/1028/files/Geodesy%20huuli_Shinechilsen%20nairuulga.pdf) (snippet)
- Per snippet, the Geodesy law gives the geodesy authority the power to **set and lift secrecy grades** for digital geodetic/cartographic data and topographic maps. **Printing maps that carry a secrecy grade requires a special permit.** — summarised from search over [greensoft.mn PDF](https://cdn.greensoft.mn/uploads/users/1028/files/Geodesy%20huuli_Shinechilsen%20nairuulga.pdf) and [legalinfo.mn lawId=222](https://legalinfo.mn/mn/detail?lawId=222) (snippet; article number not obtained)

**State secrets list (Төрийн нууцын жагсаалт)**
- The current list of state-secret information was approved by **Government resolution No. 247 (2017)** under the Law on State and Official Secrets. It has been amended several times, most recently by resolution No. 226 (2026) per the snippet. The annex itself could not be opened. — [legalinfo.mn 12878](https://legalinfo.mn/mn/detail/12878); [annex 8019](https://www.legalinfo.mn/annex/details/8019?lawid=12878) (snippet)
- The older 2004 law on the state-secrets list classified the locations, names, **maps** and protection arrangements of state-critical and special facilities. — [legalinfo.mn 497](https://legalinfo.mn/mn/detail/497) (snippet)
- A **secondary slide deck** states that topographic maps at **1:100 000 and larger scales are secret**, citing item 32 of the state-secrets list law. This is unverified against the official annex. — [slideshare "Геодези зураг зүйн хууль эрх зүйн орчин"](https://slideshare.net/keygenme/ss-19031390) (snippet, older source)
- Geodetic-point coordinate and height catalogues are handed over under state protection per the construction norms. — [legalinfo.mn lawId=207802](https://legalinfo.mn/mn/detail?lawId=207802) (snippet)
- **No source found lists soil, soil type, texture, erosion or land-quality data as state secret.**

**Land Law (Газрын тухай хууль)**
- Legalinfo shows the Land Law (lawId=216 / 103196), last amended **2023-12-07 and 2024-06-05**. Per snippet, Art. 33.8 requires public disclosure of the address, location, size and term of land granted by a competent authority and of the holder/user. That concerns cadastral and possession data, not soil. — [legalinfo.mn 216](https://legalinfo.mn/mn/detail/216); [lawId=103196](https://legalinfo.mn/mn/detail?lawId=103196) (snippet)
- A draft **General Land Law** (Газрын ерөнхий хууль, revised edition) on the parliament consultation site says information in the land information system is **public except where restricted by law**. **I could not confirm its adoption.** If the brief's "Law on Land 2024 revision" refers to this package, its in-force status is unverified. — [lawforum.parliament.mn project 205](https://lawforum.parliament.mn/project/205/); [mcud.gov.mn forum](https://mcud.gov.mn/forum/12) (snippets)
- Earlier Land Law text (per snippet) tasks agencies with running the land information database and, at aimag level, with "serving the public with information". — [tuv.gazar.gov.mn](https://tuv.gazar.gov.mn/?n=1149&p=608) (snippet)

**Copyright**
- The Copyright Law revised edition was adopted **2021-05-06**. Art. 7 is titled "subject matter not protected by copyright". A snippet indicates laws and legal acts are excluded. **Whether state maps or official technical documents are excluded was not confirmed.** — [legalinfo.mn lawId=16230812154721](https://legalinfo.mn/mn/detail?lawId=16230812154721); [ipom.gov.mn PDF](https://www.ipom.gov.mn/source/legalinfo.mn%20-%20%D0%97%D0%9E%D0%A5%D0%98%D0%9E%D0%93%D0%A7%D0%98%D0%99%D0%9D%20%D0%AD%D0%A0%D0%A5%D0%98%D0%99%D0%9D%20%D0%A2%D0%A3%D0%A5%D0%90%D0%99%20_%D0%A8%D0%B8%D0%BD%D1%8D%D1%87%D0%B8%D0%BB%D1%81%D1%8D%D0%BD%20%D0%BD%D0%B0%D0%B9%D1%80%D1%83%D1%83%D0%BB%D0%B3%D0%B0_.pdf) (snippet)

**NSDI**
- ALAGaC/ALAMGC (now ГЗБГЗЗГ) is Mongolia's National Geospatial Information Authority and runs NSDI. NSDI aims for data "collected once, used multiple times" but also to "**protect the licensed data and information**". — [UN-GGIM 2014 Mongolia NSDI](https://ggim.un.org/meetings/2014-IGSI_Beijing/documents/08_Mongolia_NSDI_ANGLI.pdf); [UN-GGIM 2017](https://ggim.un.org/meetings/2017-Tianjin/documents/7.4-Bayarmaa_Enkhtur.pdf) (snippets)
- A World Bank / Korea Green Growth Trust Fund NSDI strategy exists. Duplication and lack of data sharing are cited as core problems. — [globalbim.org summary](https://globalbim.org/info-collection/national-spatial-data-infrastructure-a-strategy-for-geo-driven-digital-transformation-and-innovation-in-mongolia/); [UN-GGIM-AP Mongolia](https://un-ggim-ap.org/sites/default/files/media/meetings/Plenary02/2nd_Mongolia.pdf) (snippets)

### Inferences
- In principle, a soil-type / texture / erosion attribute map produced by a state body is "public information". It is open unless a specific law restricts it. No source found puts soil or land-quality attributes on the secrets list.
- The likely legal hazards come from other things.
  - **Geometry:** polygons digitised on 1:25 000 / 1:10 000 classified topographic bases could fall under the Geodesy-law secrecy grading.
  - **No licence:** being "open" under the Transparency Law does not by itself grant redistribution or derivative rights. The law requires that terms of use be defined, and no CC-type terms were found for ГЗБГЗЗГ thematic data.
  - **Copyright / state property:** the revised Geodesy text makes the unified geodesy/cartography fund state property.
- The 1:100 000 secrecy threshold, if accurate, applies to **topographic** maps (relief, hydrography, infrastructure, control points). A generalised thematic soil layer without topographic content is a different object. This distinction is reasoning, not something an official text confirmed.

### Gaps
- Full text of Transparency Law Art. 12 and of the open-data rules (resolution No. 200?) could not be read. The exact default licence (if any) for opendata.gov.mn is unknown.
- The annex to resolution 247/2017 (as amended to 2026) could not be read. The 1:100 000 threshold is from an old secondary slide only.
- The adoption status of the revised Geodesy and Cartography Law and of the revised Land Law / General Land Law is unconfirmed. "Land Law 2024 revision" could not be pinned to an adopted text; only the 2023-12-07 and 2024-06-05 amendments to the existing law are visible.
- It is unknown whether Copyright Law Art. 7 excludes official maps.

---

## (b) Is land-quality / soil survey data published openly by ГЗБГЗЗГ (egazar, geoportal) and on what terms?

### Takeaway
ГЗБГЗЗГ runs a geoportal with three access levels (citizen, legal entity, government organisation). Some layers are open and downloadable as JSON/GeoJSON, while others are state secret or **paid** (QPay integration). The agency says it has posted 12 basic spatial data sets and 11 research reports to the national open-data portal. Land-quality state review (газрын төлөв байдал, чанарын улсын хянан баталгаа) results are **archived** by the agency. No evidence was found that the cropland soil map is among the open sets. No explicit licence or terms-of-use document was found.

### Cited Findings
- The agency's "Open spatial data" page says ГЗБГЗЗГ posted **11 types of research reports and 12 basic spatial data sets** to opendata.gov.mn. — [en.gazar.gov.mn/p/oron-zajn-neelttej-g-gd-l](https://en.gazar.gov.mn/p/oron-zajn-neelttej-g-gd-l) (snippet; direct fetch failed 2026-12-01); [old.gazar.gov.mn mirror](https://old.gazar.gov.mn/p/oron-zajn-neelttej-g-gd-l)
- Geoportal access has three rights levels (citizen / legal entity / state organisation). Part of the data is state secret, and part is approved through the open-data list, so access is open or **paid** depending on level. Open data downloads as JSON/GeoJSON (some reports as XLS), and payment is via QPay. — [en.gazar.gov.mn GEOPORTAL](https://en.gazar.gov.mn/p/656-111); [gazar.gov.mn spatial-data](https://www.gazar.gov.mn/service2/static/spatial-data); [old.gazar.gov.mn open data list](https://old.gazar.gov.mn/p/tajlan-sudalgaa) (snippets)
- **No separate terms-of-use / licence document for the geoportal was found.** — search 2026-12-01
- Land-quality state review for cropland uses the indicators in Art. 26 of the Law on Crop Farming (Тариалангийн тухай хууль): fertility (humus), nutrients, **soil erosion and degradation degree**. Agrophysical analysis includes structure, erosion/degradation degree and density. — [legalinfo.mn methodology lawId=17089858830931](https://legalinfo.mn/mn/detail?lawId=17089858830931&showType=1); [selenge.gazar.gov.mn](https://selenge.gazar.gov.mn/?p=1558); [en.gazar.gov.mn/p/340](https://en.gazar.gov.mn/p/340) (snippets)
- ГЗБГЗЗГ's sector archive unit holds the land-quality review documents. Review data exist for 2013–2024 on land that may be privatised to citizens. In 2017–2018 a nationwide cropland/fallow review covered **469,214.8 ha**. In 2023–2025, monitoring points (350- and 500-point lots) were contracted out. — [gazar.gov.mn organization-archive](https://www.gazar.gov.mn/service/organization-archive); [gazar.gov.mn service2 archive](https://gazar.gov.mn/service2/static/organization-archive) (snippets)
- In 2006, 523 sheets of **1:25 000 topographic maps** of the farming zone were digitised for cadastral use. This suggests the base for cropland mapping is 1:25 000 topography. — [Газрын харилцаа-2019 report](https://old.gazar.gov.mn/storage/reports/April2022/nTE9MjXVSQ0cgzFS4J37.pdf) (snippet)
- egazar.gov.mn is described as providing open land-price, valuation, fee and tax information. Soil data there was not mentioned. — [gazar.gov.mn system2/mle](https://www.gazar.gov.mn/system2/static/mle) (snippet)
- The UN SALB entry for Mongolia says "no datasets currently available" (likely stale). — [salb.un.org](https://salb.un.org/fr/node/411) (snippet)
- Other national soil maps exist from the research side: the Institute of Geography and Geoecology (IGG) "Soil map of Mongolia" with legend (adds Anthrosols for cropland), and a UNEP-hosted "Mongolia_soil" MapServer (licence not shown). — [igg.ac.mn/post/20915](https://igg.ac.mn/post/20915); [UNEP MapServer](https://uneplivemapservices.unep.org/arcgis/rest/services/Mongolia_soil/MapServer) (snippets)
- Per a 2015 FAO GSP presentation, the national soil database uses Kachinskii texture classes, and the data are mostly in Mongolian/Russian. It also gives a figure of 46.5% of arable land degraded. — [FAO GSP Mongolia 2015](https://www.fao.org/fileadmin/user_upload/GSP/docs/asia_2015/Mongolia_2015a.pdf) (snippet)

### Inferences
- The described dataset is cropland polygons with soil type, texture and erosion degree, plus aimag/soum codes, from around 2014–2015. It looks like the GIS output of the cropland land-quality state review (or a related ministry/ALAGaC project). Those outputs are held in the agency archive and sold or provided through the geoportal access tiers, rather than published as open data. This is an inference from the archive and geoportal descriptions; it is not a confirmed listing.
- Because no licence document exists publicly, any copy the site author holds was most likely obtained under a request, contract or project arrangement. That arrangement (not a public licence) determines what redistribution is allowed.

### Gaps
- It is unknown whether this specific cropland soil map is on the 2022 Open Data List or among the agency's 12 open spatial data sets. The list could not be read.
- Geoportal pricing and terms for land-quality layers were not obtained.
- The exact producing project for the 2014–2015 map (ALAGaC versus Ministry of Food, Agriculture and Light Industry versus donor project) was not identified.

---

## (c) Practical recommendation: what to ask the data provider, and how to attribute

### Takeaway
Do not rely on "it's public information" alone. Get a short **written permission** from ГЗБГЗЗГ (Газар зохион байгуулалт, геодези, зураг зүйн ерөнхий газар, info@gazar.gov.mn) or from the ministry that commissioned the map. The permission should name the licence (ideally CC BY 4.0, which is consistent with Transparency Law Art. 12.3 and the NSO precedent). It should also confirm that the layer carries no secrecy grade. Attribute the agency, the dataset title and year, and state that the product is a simplified derivative.

### Cited Findings
- The open-data provisions require holders to define **terms of use** for open data. That gives the requester a legal hook to ask the agency to state a licence. — [legalinfo.mn Transparency Law](https://legalinfo.mn/mn/detail?lawId=16390263044601) (snippet, Art. 12.3)
- Information not designated restricted or closed by law is open, so a request under the Transparency Law is the correct channel. — same (snippet)
- The geodesy authority is the body that sets and lifts secrecy grades on cartographic data. That makes it the right body to confirm "no secrecy grade" in writing. — [greensoft.mn Geodesy law PDF](https://cdn.greensoft.mn/uploads/users/1028/files/Geodesy%20huuli_Shinechilsen%20nairuulga.pdf) (snippet)
- Agency contact for NSDI/geospatial matters: info@gazar.gov.mn (ALAMGC). — [salb.un.org](https://salb.un.org/fr/node/411) (snippet)
- A CC BY 4.0 precedent exists in Mongolian government open data (NSO). — [tungaahui.medium.com](https://tungaahui.medium.com/%D0%BD%D1%8D%D1%8D%D0%BB%D1%82%D1%82%D1%8D%D0%B9-%D3%A9%D0%B3%D3%A9%D0%B3%D0%B4%D0%BB%D0%B8%D0%B9%D0%BD-%D1%88%D0%B0%D0%B0%D1%80%D0%B4%D0%BB%D0%B0%D0%B3%D0%B0-34dc0f0f5d8a) (snippet)

### Inferences (recommended request content: practical advice, not a legal opinion)
1. **Identify** the dataset: exact title, year, producer, project and scale, plus how the author obtained it (purchase, request, project partner).
2. **Ask** in writing (Mongolian), citing the Нийтийн мэдээллийн ил тод байдлын тухай хууль (open-data / terms-of-use provision):
   - (i) Is this layer on the open-data list, or does it carry any нууцын зэрэглэл (secrecy grade) or хязгаарлалт (restriction)?
   - (ii) May it be republished on a free, non-commercial public website as simplified web tiles or a raster, including derivatives?
   - (iii) Under which licence (propose CC BY 4.0) and with what exact attribution wording?
   - (iv) Are there restrictions on scale, precision or coordinates (for example, publish no finer than 1:100 000, no geodetic control, no topographic base)?
   - (v) Confirmation that no personal data is included. The dataset has no owner names, but per-field polygons linked to soum codes could be matched to cadastral parcels; Land Law Art. 33.8 already makes possession data public, so the risk is low.
3. **Attribution template** (to be replaced by whatever the agency specifies): "Эх сурвалж: Газар зохион байгуулалт, геодези, зураг зүйн ерөнхий газар (ГЗБГЗЗГ), Тариалангийн газрын хөрсний зураг, [он]. Хялбаршуулсан, боловсруулсан хувилбар; албан ёсны өгөгдөл биш." / "Source: Agency for Land Administration and Management, Geodesy and Cartography (ALAMGC/ГЗБГЗЗГ), Mongolia, cropland soil map [year]. Simplified derivative; not an official product." Add the licence name and link, the date accessed, and a note listing what was changed.
4. **Use a separate basemap** with a clear open licence (for example OpenStreetMap, ODbL attribution) rather than any ГЗБГЗЗГ topographic base. Do not include geodetic points.
5. **If no answer comes**, the conservative course is to publish only aggregated statistics (per soum or aimag) or a heavily generalised raster, and keep the request on record.

### Gaps
- No official template attribution text from ГЗБГЗЗГ was found.
- No information on typical response times or fees for such requests.

---

## (d) Does deriving coarser products (per-field soil class only, 1:100 000 generalisation) change anything?

### Takeaway
Generalisation probably reduces the **secrecy / topographic-base risk**. It moves the product to or below the reported 1:100 000 topographic-secrecy threshold and strips topographic detail. It also reduces any linkage to individual landholders. It does **not** remove the **licensing / copyright / state-property** question, because a derivative of a state data set is still derived from it. Only the provider's terms (or an explicit open licence) settle that.

### Cited Findings
- Topographic maps at 1:100 000 and larger are reported as secret (secondary, unverified). — [slideshare](https://slideshare.net/keygenme/ss-19031390) (snippet)
- The geodesy authority sets and lifts secrecy grades for cartographic data; printing graded maps needs a permit. — [greensoft.mn Geodesy law PDF](https://cdn.greensoft.mn/uploads/users/1028/files/Geodesy%20huuli_Shinechilsen%20nairuulga.pdf) (snippet)
- The revised Geodesy law text treats the unified geodesy/cartography fund as state property. — same (snippet)
- Land-allocation and possession data are themselves subject to public disclosure (Land Law Art. 33.8), so per-field geometry is not inherently confidential with respect to holders. — [legalinfo.mn 216](https://legalinfo.mn/mn/detail/216) (snippet)

### Inferences
- **Per-field soil class only** (dropping texture/erosion detail but keeping field polygons) leaves the geometry, and so any base-map secrecy concern, unchanged. It mainly reduces data volume. It is safer to generalise geometry too (for example dissolve by soil class within a soum, simplify to about 100 m tolerance, raster at 100–250 m cells).
- A **1:100 000-equivalent product or coarser** (raster with cells of 100 m or more, or vector simplified to that scale), with no topographic layers or control points, is the most defensible public form pending permission. Note that "1:100 000 and larger" is the reported secret band for topographic maps. To stay clearly outside it, a 1:200 000-equivalent or coarser product, or the agency's explicit confirmation, is safer. This is reasoning, not a confirmed rule.
- Aggregated statistics (area per soil class / erosion degree per soum) are factual summaries. They pose the lowest legal risk and are the fallback if permission is refused.

### Gaps
- No official Mongolian rule was found stating that generalised thematic derivatives of state geodata are free of secrecy grading or licence conditions.
- The exact current wording of the secrecy-list item on maps (scale thresholds, thematic versus topographic) is unverified because the annex to resolution 247/2017 (as amended) was unreadable from this session.
