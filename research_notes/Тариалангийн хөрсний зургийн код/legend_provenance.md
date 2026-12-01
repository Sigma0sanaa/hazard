# Tarialan.shp (Tarialan_Project7_Merge): code legend and provenance

Method note: I found no web source that publishes this dataset's legend. Live fetching was mostly blocked in this session. `cdn.greensoft.mn` (draft MNS soil standard), `faolex.fao.org` and `www.casss.mn` could not be reached, so web evidence below comes from **search-result summaries, not opened documents**, and is flagged as such. Most code meanings are **inferred from the data itself**. I cross-tabulated the 11,821 records, comparing the S_ind_bef tokens with the numeric fields and taking S_ind_last apart (scripts: `/tmp/claude-0/-home-user-hazard/1b5d57d8-602d-54c3-8ee0-610309d66644/scratchpad/scripts/xtab.py`, `last.py`, `last2.py`). Data-derived statements cite "dataset" and show counts. They are evidence, not a published legend.

## Q1. What does each coded field mean (S_group, Soil_id/Sub_id, S_form, S_mech, S_div, S_st_id, S_st_deg, Wind_deg, Wat_deg, Nonsoil_id) and the S_ind_bef abbreviations?

### Takeaway
The dataset gives a clear pattern for texture (S_mech). There, 64 is light loam (хш/лс), 65 is medium loam (дш/сс), 63 is heavy loam (хүш), and 66 is sandy loam (эл/сп). It also shows how the codes are built. Every attribute has its own number block (4x non-soil, 5x form, 6x texture, 7xx div, 8xx st_id, 9x st_deg, 10xx wind erosion, 11xx water erosion). For erosion, the last two digits are the degree and 00 means none. The meanings of S_form 51–53, S_div 7xx and S_st_id 8xx could not be confirmed from any source.

### Cited Findings
**Background (sourced):**
- Before 2000, Mongolian soil data used only the Russian (Kachinskii) texture classification and the Russian <1 mm fine-earth definition. Stone and gravel content were poorly recorded. — [Batkhishig & Iderjavkhlan, "Soil mapping of Mongolia", FAO GSP 2012](https://www.fao.org/fileadmin/user_upload/GSP/docs/Presentation_china_feb2012/BATKHISHIG.pdf) (search snippet)
- The Kachinskii texture series: супесчаные (sandy loam), легкосуглинистые (light loam, 20–30% physical clay <0.01 mm), среднесуглинистые (medium loam, 30–40%), тяжелосуглинистые (heavy loam, 40–50%), легкоглинистые (light clay). — [studfile: Классификация почв по механическому составу (Качинский)](https://studfile.net/preview/9911966/page:2/); [ecosystema.ru](https://ecosystema.ru/08nature/soil/i07.htm) (search summaries)
- Elluvium sits on upper slopes and watersheds and is unsorted. Deluvium is slope-wash material on lower slopes. Elluvium-deluvium sits mid-slope. — same Russian soil-science search summary ([ecosystema.ru](https://ecosystema.ru/08nature/soil/i07.htm) / [studopedia](https://studopedia.org/11-31905.html)). Not opened.
- A 2021 draft Mongolian standard, "Газар зүйн мэдээлэл. Хөрсний орон зайн өгөгдлийн үзүүлэлт" (ICS 35.240.70), defines code lists for B.1.7 "Хөрсний янз дүрс – Soil form value", B.1.8 "Хөрсний механик бүрэлдэхүүн – Soil texture value" and B.1.11 "Хөрсний чулуужилт – Soil lithification value". Its texture list reportedly includes "Хөнгөн шавранцар /loam/", "Дунд шавранцар /clayLoam/" and "Элсэнцэр /sandyLoam/". — [MNS draft 2021 (greensoft.mn copy)](https://cdn.greensoft.mn/uploads/users/1028/files/attach(15).pdf). Known only from search snippets; the host was blocked, so the actual numeric codes are unverified.
- The same draft reportedly says the soil spatial database has 11 object types, 9 data types and 21 code lists. — [MNS draft 2021](https://cdn.greensoft.mn/uploads/users/1028/files/attach(15).pdf) (search snippet)

**Data-derived (dataset cross-tabs; inference, not a published legend):**

*S_group / Soil_id / Sub_id* (the soil names are in the dataset itself):
- S_group 1 goes with Soil_id 11–16, all mountain soils: 11 mountain tundra, 12 mountain taiga/forest, 13 mountain chernozem, 14 high-mountain meadow, 15 mountain kastanozem (хүрэн), 16 mountain desert-steppe.
- S_group 2 goes with Soil_id 21–23, the plain (zonal) soils: 21 chernozem/meadow chernozem, 22 kastanozem (хүрэн) types, 23 desert-steppe brown (бор).
- S_group 3 goes with Soil_id 31–34, the intrazonal/hydromorphic soils: 31 meadow, 32 alluvial, 33 мараа (takyr-like), 34 sands.
- Sub_id is Soil_id plus a 2-digit subtype, e.g. 2203 "Жинхэнэ хүрэн хөрс". Counts by group: G1 3,789, G2 5,195, G3 2,837.
- Inference: this matches the three-tier layout of the Mongolian genetic classification (mountain / plain / intrazonal). I found no published code table for these numbers.

*S_mech, from S_ind_bef texture abbreviations* (number of polygons with the abbreviation, then the S_mech value it falls on):

| Abbrev in S_ind_bef | Likely meaning | n | S_mech it maps to |
|---|---|---|---|
| хш | хөнгөн шавранцар (light loam, Rus. легкий суглинок) | 3156 | 64 (99.1%) |
| лс | легкосуглинистый (Russian abbreviation, light loam) | 569 | 64 (92%), 66 (5%) |
| л | probably легкосуглинистый | 83 | 64 (100%) |
| дш | дунд шавранцар (medium loam) | 419 | 65 (88.5%), 64 (5%), 61 (5%) |
| сс | среднесуглинистый (Russian, medium loam) | 142 | 65 (61%), 64 (29%), 66 (9%) |
| хүш | хүнд шавранцар (heavy loam) | 35 | 63 (100%) |
| эл | элсэнцэр (sandy loam, Rus. супесь) | 1137 | 66 (99.7%) |
| сп | супесь / супесчаный (Russian, sandy loam) | 346 | 66 (97%) |
| дэл | ? (an элсэнцэр variant) | 83 | 66 (100%) |
| хэл, хэ | ? | 1 each | 67 |

- Inferred S_mech legend:
  - **63** = heavy loam (хүнд шавранцар)
  - **64** = light loam (хөнгөн шавранцар)
  - **65** = medium loam (дунд шавранцар)
  - **66** = sandy loam (элсэнцэр)
  - **67** = probably sand (элс), only 5 polygons
  - **60, 61, 62** (9, 21, 2 polygons) cannot be resolved. They might be clay or gravel classes.
- The codes are not in particle-size order (63 heavy, 64 light, 65 medium). If the inference is right, the code list is not a monotone fine-to-coarse scale.
- The old indices mix Mongolian abbreviations (хш, дш, хүш, эл) with Russian ones (лс, сс, сп). This fits a legacy Soviet–Mongolian survey heritage (see the Kachinskii note above).
- Prefixes к-, с-, сх-, м-, д-, үч- before the texture abbreviation (кдш, сххш, схэл, мдш, үчэл…) keep the texture code of the base abbreviation. They look like texture modifiers, perhaps for gravel/stone or carbonate, but their meaning is **unknown**.

*Parent material in S_ind_bef (capital-letter suffix)*:
- Д 4,593, ЭД 912, А 417, Э 299, К 12, ДП 8.
- Inferred readings: Д = делювий (deluvium), Э = элювий (elluvium), ЭД = элювий-делювий, А = аллювий (alluvium), ДП = делювий-пролювий. К is uncertain (колювий/colluvium?).
- Parent material is **not** carried by S_form. Д is spread over S_form 52 (55%), 53 (26%), 50 (13%) and 51 (6%). So parent material seems to have been dropped in the new coding, or kept in a field that is not in this export.
- A capital "У" between the number and the abbreviation (e.g. "24УэлЭД", 934 polygons) goes with S_form 50 in 92% of cases. Its number (24) maps to Sub_id 1502 "Уулын хүрэн хөрс" (583 of 610). One guess is that У = уулын (mountain), but this is unconfirmed.

*S_ind_bef numbers*:
- The leading numbers are legacy map-unit numbers. They relate to Sub_id many-to-many: 242 maps to 2203 (67%), 2202 (17%) and 1502 (14%); 46 maps to 3206 (98%); 262 maps to 2106 (98%).
- About 1,168 polygons have an empty S_ind_bef, and many hold only a number ("94", "58-60"). The old source maps therefore used at least two kinds of legend: number-only units and full formula indices.
- 2-digit suffixes such as "…94", "…95", "…91", "…93" often equal S_st_deg. For example, the suffix 95 goes with S_st_deg 95 in 82% of cases and 94 with 94 in 49%. So S_st_deg seems to carry over a numeric modifier from the old index.

*S_ind_last structure*:
- There are two templates.
  - 29-character version: Sub_id(4) + S_form(2) + S_mech(2) + S_div(3) + second-div slot(3, "000") + S_st_id(3) + S_st_deg(4) + Wind(4) + Wat(4).
  - 31-character version: adds a 2-digit slot after Sub_id holding 40/41/45. This is the Nonsoil_id value; the ArcGIS process history includes `CalculateField Tarialan Nonsoil_id 40`, but no Nonsoil_id field is in the exported DBF. Its second-div slot is "700", or "703" in the metadata example.
- 946 records hold two components joined by "-". These are soil complexes.
- In the 29-character strings, the S_form slot is "00" where the S_form field says 50 (2,169 cases). Inference: **50 = "not specified / default form"**, and 51–53 are real form classes.

*S_form 50–53*:
- Counts: 50 = 5,526; 52 = 4,249; 53 = 1,676; 51 = 370. Group 3 (alluvial/meadow) soils are almost all 50.
- The field name and the MNS draft's B.1.7 "Хөрсний янз дүрс (soil form)" suggest a soil-variety code list. That might cover profile thickness or carbonate/gleying variants. **The meaning of 51–53 is unknown.**

*S_div 700–728*:
- 701 is dominant (8,357). Then come 702 (1,282), 706 (1,057), 716 (376) and 704 (332). Codes 702/704/706 occur mostly with S_st_id 801.
- **Meaning unknown.** A second 3-digit div slot exists in S_ind_last, so it is probably a classifier where complexes can take two values. Candidates are soil depth or thickness classes, or the "хөрсний зүйл" (soil species) level. Unconfirmed.

*S_st_id 800–810 and S_st_deg 90–96*:
- S_st_id: 802 = 5,756, 804 = 3,201, 801 = 2,424, 808 = 311. Almost no polygon has 800, so 800 is not a common "none" value.
- S_st_deg: 90 = 9,333 (79%), then 94, 91, 95, 92, 93, 96. There are also 4-digit combinations (9194, 9295, 9491, …) that join two 2-digit degrees, probably for two components or two attributes.
- Inference: S_st_deg is a degree scale where **90 = none/not expressed**. S_st_id is a type class that every polygon has.
- "st" could stand for stoniness (чулуужилт, MNS B.1.11), soil structure, or salinity. **Not confirmed.** The FAO note that older Mongolian data rarely recorded stone/gravel argues weakly against a fully populated stoniness field.

*Wind_deg / Wat_deg*:
- Each field has its own block: 10xx = wind erosion (салхины элэгдэл) and 11xx = water erosion (усны элэгдэл).
- "00" = no erosion. Wind 1000 + Water 1100 covers 10,580 polygons (90%).
- The last two digits look like a degree, 01–05. Wind uses 01, 03 and 05; water uses 01–05. That could mean 01 weak (сул), 03 medium (дунд), 05 strong (хүчтэй), with 02 and 04 as intermediates. This is **inference only**; I found no source giving the scale.
- Data errors:
  - Wind_deg 1103 always comes with Wat_deg 1003 (114 polygons). The values look swapped between the two fields.
  - Wat_deg = 1000 (513 polygons) is a wind-block code in the water field. It probably means "no water erosion" entered with the wrong prefix.

### Inferences
- The coding scheme is a purpose-built GIS attribute code list. Each attribute has its own hundreds or thousands block, so one concatenated key, S_ind_last, can be parsed by position. The original free-text Soviet-style map formula, S_ind_bef ("before"), was translated into it in a single campaign (CalculateField runs on 2014-09-29).
- The confirmed part is texture. Everything else (S_form, S_div, S_st_id/deg, erosion degrees) needs the original legend document from the producing agency.

### Gaps
- I found no document that gives the numeric codes 50–53, 60–67, 700–728, 800–810, 90–96, 1000–1105 or 40/41/45. The draft MNS soil spatial-data standard is the best lead, but its host (cdn.greensoft.mn) was blocked here and the snippets did not show the numbers. It is also a 2021 standard, later than the 2014–2015 dataset.
- The modifiers к-, сх-, м-, үч- and the suffix К are not resolved.
- The Mongolian erosion-degree classes (сул/дунд/хүчтэй, plus any "маш хүчтэй" level) and their numbering were not confirmed.

## Q2. Which Mongolian standards or schema documents define these codes?

### Takeaway
The closest formal match is the MNS 6925 geospatial data specification series. Its part for soil, MNS 6925-18:2021 "Хөрсний орон зайн өгөгдлийн үзүүлэлт", has code lists for soil form, texture and stoniness. It was adopted in 2021, after this dataset, so at most it inherits from or formalises the same scheme. I found no 2014-era MNS or ALAGaC schema document that gives these numbers.

### Cited Findings
- The Geospatial Agency (gazar.gov.mn) lists approved spatial-data specification standards in the MNS 6925 series, with the soil specification as 6925-18 (2021). The series sits alongside land use, land cover, buildings and cadastral parcels. — [gazar.gov.mn: spatial-data standards page](https://www.gazar.gov.mn/service2/static/spatial-data) (search summary)
- The draft defines the structure and content of the soil spatial database, covering basic soil data and soil cover, with 11 object types, 9 data types and 21 code lists. — [MNS …:2021 draft](https://cdn.greensoft.mn/uploads/users/1028/files/attach(15).pdf) (search snippet; not opened)
- Other parts of the series, e.g. MNS 6925-15:2021 for address spatial data, are in the official standards catalogue. — [estandard.gov.mn](https://old.estandard.gov.mn/standard/v/6782)
- MNS ISO 11074-2:2001 (soil quality vocabulary) exists, but it is a terminology standard and not a map code list. — [greenassessment.mn PDF](http://greenassessment.mn/upload/files/20010426_MNS_ISO_11074-22001_%D0%91%D0%B0%D0%B9%D0%B3%D0%B0%D0%BB%D1%8C_%D0%BE%D1%80%D1%87%D0%B8%D0%BD._%D0%A5%D3%A9%D1%80%D1%81%D0%BD%D0%B8%D0%B9_%D1%87%D0%B0%D0%BD%D0%B0%D1%80_._%D0%A2%D0%B0%D0%B9%D0%BB%D0%B1%D0%B0%D1%80_%D1%82%D0%BE%D0%BB%D1%8C_._2-%D1%80_%D1%85%D1%8D%D1%81%D1%8D%D0%B3_.pdf)
- A Ministry of Environment and Tourism order on methodology, hosted on FAOLEX, has tables tying humus-loss calculation to texture, with stone and gravel (>2 mm) correction coefficients. It is a soil-degradation method, not a map legend. — [FAOLEX mon186284](https://faolex.fao.org/docs/pdf/mon186284.pdf) (search summary; host blocked)
- The Mongolian soil measurement procedure lets texture be classed either by the international triangle or by the Kachinskii classification. — search summary pointing to [igg.ac.mn: Хөрсний механик бүрэлдэхүүн тодорхойлох](https://igg.ac.mn/c93cc79d) (not opened)

### Inferences
- Candidate standards named in the brief, such as "MNS 3297/3298/5918", did not appear in any result tied to map codes, so I cannot confirm them as the source.
- The most likely defining document is an internal ALAGaC/contractor technical guideline for building the cropland soil database in 2014. MNS 6925-18 may later have formalised it. This is unverified.

### Gaps
- The full text of MNS 6925-18:2021 and its code-list numbers. If it reuses 5x/6x/7xx/8xx/9x/10xx/11xx blocks, that would confirm the lineage.
- Any 2013–2014 ALAGaC order (тушаал) or technical guideline on "тариалангийн газрын хөрсний мэдээллийн сан".

## Q3. Who produced it ("Project7"), and is it openly published or restricted?

### Takeaway
It was most likely produced by or for ALAGaC (Агентлаг ГЗБГЗЗГ, now ГЗБГЗЗЕГ), under the state land condition and quality control (газрын төлөв байдал, чанарын улсын хянан баталгаа) programme, or a national cropland soil-database compilation linked to it. The dataset covers about 1.0 million ha in 19 aimags, close to the national arable-land figure. "Project7" is not explained by any source I found. No public release was found, so it should be treated as restricted or internal agency data.

### Cited Findings
- ALAGaC runs planned state land condition and quality control every five years, by land type: pasture, cropland, fallow and urban land. For cropland and fallow it assesses soil fertility and erosion. Specialised licensed organisations carry it out. — [en.gazar.gov.mn/p/340](https://en.gazar.gov.mn/p/340); [legalinfo.mn procedure](https://legalinfo.mn/mn/detail?lawId=17089858830931&showType=1); [Khovd land office](http://khovdgazar.mn/r/1493) (search summaries; not opened)
- The 2014 ALAGaC work plan included state land condition and quality control on 52,822.2 ha. — [gazar.gov.mn 2014 plan](https://www.gazar.gov.mn/transparency/post2/gazryn-harilcaa-geodezi-zurag-z-jn-gazryn-2014-ony-jl-azhillagaany-t-l-vl-g) (search summary). This is far smaller than 1.0 Mha. If the summary is right, the dataset is a **compilation or merge** (hence "_Merge") rather than one year's field survey.
- ALAGaC's 2015 work plan is published, but the search summary mentioned no soil-map item. — [gazar.gov.mn 2015 plan](https://www.gazar.gov.mn/transparency/post2/gazryn-harilcaa-geodezi-zurag-z-jn-gazryn-2015-ony-jl-azhillagaany-t-l-vl-g)
- Mongolia's arable land was 911,691.43 ha (0.8% of territory) at the end of 2013, with 57.2% of cultivated area affected by erosion. — [Land Suitability Evaluation for Agricultural Cropland in Mongolia (ResearchGate)](https://www.researchgate.net/publication/320019808_Land_Suitability_Evaluation_for_Agricultural_Cropland_in_Mongolia_Using_the_Spatial_MCDM_Method_and_AHP_Based_GIS). The same work used ALAGaC soil survey archives from 1989–2009 as reference data.
- A 2025 study says its 2014–2018 soil data came from ALAGaC and field surveys began only in 2019. So ALAGaC held cropland soil data for 2014 onward and passed it to researchers on request. — [Canadian Journal of Remote Sensing 2025](https://doi.org/10.1080/07038992.2025.2564877)
- ALAGaC also contracts companies for rangeland quality assessments every five years. This is a parallel strand of the same land-quality programme. — [National Report on the Rangeland Health of Mongolia 2015](https://jornada.nmsu.edu/files/Mongolia-Rangeland-health-Report_EN.pdf)
- The ALAGaC reports "Газрын харилцаа-2016" and "-2019" include soil maps among land-evaluation maps and mention cropland soil surveys ordered by ALAGaC. — [Газрын харилцаа-2016](https://old.gazar.gov.mn/storage/reports/April2022/IC6S7ufv6L5MaIYw1sy2.pdf); [Газрын харилцаа-2019](https://old.gazar.gov.mn/storage/reports/April2022/nTE9MjXVSQ0cgzFS4J37.pdf) (search summaries; not opened)
- The agency's sector archive holds 2013–2015 land-relations, geodesy and cartography materials and technical reports. That is where an original legend or technical report would sit. — [gazar.gov.mn: Салбарын архивын хэлтэс](https://www.gazar.gov.mn/service/organization-archive)
- Dataset metadata: resTitle "Tarialan_Project7_Merge". Process history shows ArcGIS Desktop 10.1 CalculateField runs on 2014-09-29 that set S_ind_last, S_group, Soil_id, Sub_id, Nonsoil_id, S_form, S_mech, S_div, S_st_id, S_st_deg, Wind_deg, Wat_deg, Amg_code, Sum_code and Soil_name. CreaDate/ModDate are 2015-12-07. No organisation, contact, abstract or credits are filled in. — dataset `Tarialan.shp.xml`

### Inferences
- **Origin (most likely):** an ALAGaC-commissioned national cropland soil database. Legacy cropland soil survey maps were digitised; their Soviet-style formula indices are kept in S_ind_bef and were recoded into a numeric attribute schema. The work ran from 2014-09 to 2015-12.
  - Several facts support this: the coverage is national and cropland-only (≈1.0 Mha vs 0.91 Mha arable in 2013); aimag and soum codes are attached; the agency ran five-yearly cropland quality control; and researchers report getting 2014-on cropland soil data from ALAGaC.
  - The Institute of Geography-Geoecology or MULS soil scientists may have been the contractor. I found no evidence for either.
- **"Project7":** probably an internal file or project label, e.g. the 7th work package or contract, or the merge of several regional project files. Only 5 of 19 aimags have Amg_name filled in, which also suggests per-region pieces merged together. No source links "Project7" to JICA, KOICA, the World Bank or any named project.
- **Access:** I found no open-data portal entry, metadata record or licence. Researchers mention getting ALAGaC soil data directly, so the dataset should be treated as restricted or internal agency data (ГЗБГЗЗЕГ) unless the agency confirms otherwise.

### Gaps
- The contractor name, the contract or project number ("Project7") and the original technical report and legend were not found. The next step is a request to the ГЗБГЗЗЕГ archive (Салбарын архивын хэлтэс) or the Land Quality department, citing "Tarialan_Project7_Merge" and the 2014 cropland soil database.
- The hosts gazar.gov.mn/old.gazar.gov.mn report PDFs, cdn.greensoft.mn, faolex.fao.org and casss.mn could not be opened from this session. Allowing them in the session network settings would let the MNS draft code lists and the 2016/2019 ALAGaC reports be checked directly.
