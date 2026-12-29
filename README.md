# Floodplains

An interactive relief and 3D atlas of Short’s Family Farm, Chimacum Creek and the Quimper Peninsula. The static site starts at the farm. It includes field estimates, FEMA flood hazard, stream buffers, drainage boundaries, land cover, habitat, groundwater observations and LiDAR download links.

## Local preview

On macOS, run the following in Terminal from the repository root. The launcher uses Python 3.9 or newer and opens the farm atlas. It tries port 8794 first and picks a free port if another app is using it. Keep the Terminal window open while exploring. Press **Control-C** to stop the server.

~~~sh
python3 Start-Floodplains.command
~~~

Keep the launcher beside the repository’s `docs/` folder. Use the URLs printed in Terminal if the port changes.

| View | Default local URL |
| --- | --- |
| All views | [Searchable index](http://127.0.0.1:8794/?index#farm) |
| Survey tools | [Groundwater](http://127.0.0.1:8794/#groundwater) · [LiDAR tiles](http://127.0.0.1:8794/#lidar) |
| Short’s Family Farm | [Farm atlas](http://127.0.0.1:8794/#farm) |
| Port lands, coast and seabed | [Port map](http://127.0.0.1:8794/#port) |
| Farm projects | [Compare fields and review projects](http://127.0.0.1:8794/?projects#farm) |
| Kelp and water quality | [Quimper surveys](http://127.0.0.1:8794/#port/kelp) · [North Beach](http://127.0.0.1:8794/#port/north_beach) · [Seaweeds](http://127.0.0.1:8794/#port/seaweed) · [Paper mill](http://127.0.0.1:8794/#port/mill) |
| Oxygen and living systems | [Farm comparison](http://127.0.0.1:8794/?water=cascade#farm) · [Mill comparison](http://127.0.0.1:8794/?water=air#port/mill) |
| Lease proposal | [Printable working draft](http://127.0.0.1:8794/Shorts-Farm-Proposal.html) |
| Bioavailability & Nutrient Pathways | [Crop candidates and evidence](http://127.0.0.1:8794/?pathways#farm) |
| Circaevum 2D and 3D clocks | [Floodplain clocks](http://127.0.0.1:8794/?clocks#farm) |
| Chimacum Creek | [Full watershed](http://127.0.0.1:8794/#watersheds/chimacum) |
| Quimper Peninsula | [Regional atlas](http://127.0.0.1:8794/#peninsula) |
| Pilot strips and monitoring | [Field plan](http://127.0.0.1:8794/Shorts-Farm-Field-Plan.html) |
| Original design and RFP timeline | [Local concept](http://127.0.0.1:8794/Shorts-Farm.html) |

To leave another preview running on port 8794, run this from the repository root. It picks a free port and prints the links without opening a browser.

~~~sh
./Start-Floodplains.command --port 0 --no-browser
~~~

Use the printed `127.0.0.1` address. The launcher rejects `localhost`. Browser storage is specific to each browser and origin, including the port.

For a server-free preview on macOS, run these commands from the repository root. Rebuild the snapshot after edits. The similarly named file under `docs/` is a redirect.

~~~sh
node scripts/standalone.cjs Chimacum-LiDAR.html
open ./Chimacum-LiDAR.html
~~~

The [concept](concept/) directory preserves the Workbench model, RFP schedule, downloadable timeline and optional local Circaevum connection. You can also open [Shorts-Farm.html](concept/Shorts-Farm.html) directly. Review internal planning targets before sharing the repository. Only [docs](docs/) is published to Pages.

For a preview limited to the Pages site, run the following command from the repository root.

~~~sh
python3 -m http.server 18794 --bind 127.0.0.1 --directory docs
~~~

Open [the farm](http://127.0.0.1:18794/#farm), [Chimacum Creek](http://127.0.0.1:18794/#watersheds/chimacum) or [all watersheds](http://127.0.0.1:18794/#watersheds). The old Chimacum-LiDAR.html URL redirects to the same application. Use a modern browser with gzip DecompressionStream support. The 3D view requires WebGL 2. WebXR additionally depends on a compatible headset and secure origin.

## Navigating Floodplains

**Index** opens one set of destinations. It stays beside the map on wide screens and opens over the map on smaller ones. Press **/** to search, **Enter** to open the highlighted match, or **Escape** to clear the search or dismiss the compact index. The **Floodplains** name returns to the farm map.

| Group | Contents |
| --- | --- |
| Short’s Farm | Fields and lease estimates, project review, nutrient pathways, field plan and proposal. The local launcher also lists the original design and timeline. |
| Regional maps | Valley, watersheds, estuary, peninsula, town waterfront and Port property. Cycling appears on the peninsula and waterfront. |
| Water studies | Kelp surveys, seaweed projects, paper mill and oxygen systems. |
| Tools & sources | Circaevum clocks, groundwater, LiDAR downloads and sources. |

Search for a specific feature such as **lagoon**, **lichen**, **tides** or **mustard** to open it directly. Within the atlas, browser Back and Forward move among map and project views while retaining the active lease selection. The URL records the view. A reload starts a new estimate. The proposal and field plan each have a section selector and a link back to the index. In the standalone edition these documents open separately so the map stays available.

## GitHub Pages

The publish directory is **docs** on **main**. All application and data paths are relative. The website needs no package installation, server process, API key or build step.

1. Push the reviewed main branch to the GitHub repository when ready to publish.
2. Under Settings → Pages → Build and deployment, choose **Deploy from a branch**, **main** and **/docs**, then save.
3. Once deployment completes, check the [project site](https://overview-solutions.github.io/floodplains/), [farm](https://overview-solutions.github.io/floodplains/#farm) and [watershed deep link](https://overview-solutions.github.io/floodplains/#watersheds/chimacum). These addresses assume the default project domain.

The dotfile in docs disables Jekyll processing. Files in docs are delivered to visitors, including the terrain, public reference data and default pricing assumptions. Confirm source attribution and redistribution terms before public release. See [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Port lands and farm projects

The 29 December 2026 ecological network handoff informs the proposal, four project views and regional site index. It is a design brief. Each map layer retains its own evidence and limitations. The existing field plan, wetland restoration layers, lease calculator and farm/valley/peninsula terrain remain independent.

**Farm projects** opens a planning panel on the farm. Inspect the four draft sites without editing the lease basket. The comparison uses the individually inspected field first, then the numbered fields in the basket, then all 21. It always screens the union of Zone A and the chosen stream buffer, including when their shading is hidden. The estimate covers entire mapped fields at the existing rates. Outside both layers is a geometric difference, with no guarantee of access, safety or suitability. **Save comparison** exports the field breakdown, detection dates, tenancy checks and work packages to CSV. **Seasonal review** reuses the existing Pacific-time seasonal and day clocks. No site streams live data.

The [proposal](docs/Shorts-Farm-Proposal.html) is a standalone discussion draft with a review checklist. It assumes up to half an acre at each of four sites, starting with Fields 11 and 3 and reserving 19 and 24. The maximum two-acre illustration costs $25/month at the field rate. No precise strip boundaries have been drawn. The regional appendix, stewardship actions and contained lagoon study require separate decisions. The proposal and field plan are embedded in the single-file export. External references need internet access.

**Port lands & waters** loads regional data on demand. Select a marker, a parcel or a record in the list. The record list also exposes overlapping properties. Deep links accept a site ID, for example [Quilcene Bay](http://127.0.0.1:8794/#port/herb_beck) and [Boat Haven](http://127.0.0.1:8794/#port/boat_haven). Select open water to inspect the modeled elevation in meters. Switching between maps retains the estimate. The optional buffer layer in this map covers the Chimacum drainage only.

### Evidence log

| Source | Map use and limit |
| --- | --- |
| [Jefferson County parcel GIS](https://gisweb.jeffcowa.us/server/rest/services/OpenData/TaxParcelsStatePlane/MapServer/6), roll dated 2026-12-28 | 66 polygons by assessor PIN for owner 25026, excluding airport improvements 001284022. Thirteen legal descriptions contain a tideland reference. A mixed parcel cannot support a tideland acreage calculation. The Gardiner easement is shown as a separate interest. |
| [Washington DNR inventory](https://gis.dnr.wa.gov/site3/rest/services/Aquatics/AQ_ENC_Public_Prod/MapServer/25), retrieved 2026-12-29 | Three state aquatic management polygons at Boat Haven, Point Hudson and Hadlock. [DNR’s listing](https://dnr.wa.gov/sites/default/files/2025-12/aqr_ports_31_agree.pdf) and [Port packet](https://portofpt.com/wp-content/uploads/20210811-Comm-Mtg-Pkt.pdf#page=32) support review of 20-080014. Verify the signed term and amendments before relying on management rights. |
| [Port facility plan](https://portofpt.com/wp-content/uploads/CSHI-2020-Update-Final.101420.pdf), October 2020, and [2024 update](https://portofpt.com/wp-content/uploads/Res.-830-24-CSHI-Update.pdf) | Historical facility descriptions and interests. Fort Worden Beach, Union Wharf and City Dock have approximate locators only. The district boundary and mapped kelp convey no property rights. |
| [NOAA Puget Sound DEM 5165](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ngdc.mgg.dem%3A5165), 2014 | Interpolated regional land and seabed surface. Zero is NAVD88. Marine shading uses 25 m intervals. Tide predictions use a separate datum. Unsuitable for navigation, tide limits, dredging, design or title. |
| [2016 farm baseline](https://portofpt.com/wp-content/uploads/ShortsFamilyFarmCE_BaselineConditionsReport.pdf) and [2025 creek report](https://static1.squarespace.com/static/6485f405a36f3c649e176206/t/68960570885354540e6e065f/1754662256684/Final%2BAugust%2BRCG%2BReport%2B8-7-25.pdf#page=14) | Dated observations of winter birds and creek conditions. Historical water-quality comparisons do not establish cause. Downstream salmon timing does not establish farm use. The satellite dates are a limited sample without a flood return period. |
| Existing fish, wetland, kelp, wildlife and connectivity layers | Records retain their original geographic coverage, vintages and evidence in **Sources & limits**. A habitat inventory does not establish movement. TerrAdapt connectivity polygons are model results. Named potential links to neighboring forests are hypotheses pending field checks. No precise animal routes or sensitive new observations are published. |

### Data maintenance and decisions

- `scripts/port-interests.py` refreshes the public assessment and DNR snapshot with standard Python. It checks PIN groups and DNR agreement records. Review every change against current deeds and amendments. A site grouping is a navigation aid. Do not infer that a parcel is for lease. Dates, source URLs, confidence and record identifiers are joined through the source key in `docs/data/port-interests.json`. Polygon parts and holes use NAD83 / UTM zone 10N meters (EPSG:26910), serialized to millimeters without implying survey precision.
- `docs/data/port-sites.json` contains reviewed descriptions, access constraints, project ideas and cited pages. `scripts/port-locators.cjs` records approximate WGS84 facility locations separately. Unverified legal footprints stay absent. Rebuild locators and terrain with `python3.13 scripts/pack-port.py` using Node and Python with rasterio, pyproj and NumPy. The source TIFF cache is `scratch/regional/dem172.tif`. Check NOAA mosaic item 172 against DEM 5165 before a fresh download.
- NOAA is bilinearly resampled to 1,600 × 2,200 cells, 20 m each, northwest edge (497500 E, 5334800 N). The gzip binary stores little-endian signed 16-bit decimeters, absolute at each row start and deltas thereafter. The 3D mesh samples every fourth cell with 4× vertical exaggeration. Parcel vertices are projected separately so small lots remain selectable. Existing valley, farm, drainage and peninsula grids share the CRS. The overlays use affine transformations, with no area calculations on display pixels.
- Before entry, resolve the Field 1 versus 11 discrepancy and confirm Field 19 availability, rights of way, maintenance lanes, operator consent, the easement, wetlands and permit scope. Obtain quotes, identify responsible parties and verify the [RFP and addenda](https://portofpt.com/bids-rfps-rfqs/). Research requires a site survey, containment and disposal review, separate authorization and funding. Shoreline work requires current ownership, encumbrance, treaty-rights and public access review.
- The station symbols are study reaches at mapped channel vertices and the traced lagoon. Surveyed station geometry, calibrated measurements, model outputs and biomass dispositions are unknown. Keep those records empty until verified. Future observations need stable IDs, site, method, timestamp with zone, units, calibration, uncertainty, verification date, source, access restrictions and an explicit measured, estimated or modeled status. Preserve source readings separately from imagery or interpolation. Compare upstream, downstream and independent reference stations during seasonal and flood events. Log oxygen (mg/L), temperature (°C), light, level, flow and nutrients with sampling effort.
- Any proposed predictive model is for offline comparison first. Compare water, oxygen and nutrient balances with independent observations and a withheld season. Store versions, uncertainty and operator decisions. The atlas has no control path to pumps, lights, creek flows or releases. Retain independent safety limits and require human approval for field work.

## Kelp surveys and water systems

**Water studies** groups surveys, seaweed projects, industrial discharge and oxygen comparisons. The markers identify survey and facility locations. They convey no ownership, access, impact or approval. The [regional appendix](docs/Shorts-Farm-Proposal.html#water) separates the concepts from the farm request.

- [DNR floating kelp](https://services.arcgis.com/4x406oNViizbGo13/arcgis/rest/services/WA_State_Floating_Kelp_Inventory_1989_2024/FeatureServer/6) shows bull kelp persistence over 1989–2024 in five classes. The separate combined footprint covers 2020–24. Use comparable tide and current windows when reconciling [MRC imagery](https://www.jeffersonmrc.org/media/htthibxj/kelpsatellitereport_2024_reduced.pdf) with the nine [North Beach samples](https://www.jeffersonmrc.org/media/21086/q4_t38_yr2-bullkelpprojectsummary.pdf#page=29). The fixed camera is proposed.
- Run `python3 scripts/pack-nearshore.py` with pyproj and curl from the repository root. It reuses `scratch/nearshore/geo6.json` if present. Check survey transcriptions and source coordinates before changing the snapshot. Rings are stored as centimeter offsets from a local EPSG:26910 origin. The scale preserves the original geometry and does not indicate field accuracy.
- `python3 scripts/pack-mill.py` rebuilds the January–November 2026 [EPA ECHO](https://echo.epa.gov/effluent-charts?p_id=WA0000922) series. Review revisions against [Ecology](https://apps.ecology.wa.gov/paris/FacilityDetails.aspx?FacilityId=34516979). Monthly average loads and single nutrient samples describe basin effluent. April daily peaks are a separate transcription from [Ecology’s notice](https://apps.ecology.wa.gov/paris/DownloadDocument.aspx?id=648280#page=6). No ambient measurements or pollution plume are derived from these records.
- `?water=` accepts `air`, `oxygen`, `fountain`, `cascade`, `lichen` or `algae`. Optional `setting` values are `farm`, `mill` and `creek`. The illustrative oxygen inventory is change in mg/L × m³ ÷ 1,000 in kg. It excludes demand, water exchange and transfer losses. Lichen panels are a terrestrial research concept with no oxygen credit.

## Bioavailability & Nutrient Pathways

Open **Nutrient pathways** under **Short’s Farm** in the index. The view starts on the inspected field, the first selected field in a multi-field estimate, or Field 11 on first use. Changing fields here leaves the map, quote and restoration overlays intact. Sprout Farm broccoli sprouts and indoor button mushrooms have their own batch scenarios with no field assignment. The links in the view identify the published sources reviewed December 24, 2026.

The pathway separates food chemistry, human uptake, experimental mechanisms and clinical outcomes. Broccoli contributes glucoraphanin. Active myrosinase from broccoli or mustard can convert it to sulforaphane. The app assumes no fixed conversion rate. It also distinguishes spermidine in wheat germ, shelled peas and mushrooms from total polyamines. Food concentration alone cannot establish absorbed dose or health effects.

**Seasons** shows a pink comparison arc for the planning year. Regional harvest windows follow [WSU’s western Washington calendar](https://extension.wsu.edu/pnw-gardeners-handbook/chapter-7-vegetable-gardening/) and [spring wheat guidance](https://wpcdn.web.wsu.edu/wp-extension/uploads/sites/2056/2023/05/Growign-Wheat-in-Western-Washington.pdf#page=7). For drawing, late month starts on the 21st, mid-month spans the 15th at either endpoint and early month ends on the 10th. These dates approximate regional guidance. Actual harvests require field records. Mustard uses seed maturity, mushrooms use flushes and sprouts use batch age. Mark a proposed date to compare a single day instead. **Crop rotation** compares the candidate with the existing three-year proposals for Fields 11 and 19. Closing the clock returns the Pacific date to the pathway view.

**Field exposure** reads the current channel set, buffer width, projected union and FEMA Zone A acres directly from the existing farm tables. Winter water detections use the same Sentinel-2 dates as Seasons. These screens cannot establish contact with floodwater or clear a lot. The scenario selector stays in memory. The field plan’s wet meadow, habitat and infrastructure holds are excluded from food estimates as a conservative planning choice. The [FDA flood guidance](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/guidance-industry-evaluating-safety-flood-affected-food-crops-human-consumption) and [sprout safety guidance](https://www.fda.gov/media/180122/download) inform the warnings.

### Nutrient yield records

No verified local harvest and composition pairs were available for this edition. Missing or withheld amounts appear as dashes. Only add reviewed, publication-safe pairs to `NutrientPaths.records` in `docs/pathways.js`. Keep raw reports and personal information outside `docs/`. Each pair has two objects.

- Both `composition` and `harvest` require matching `crop` (profile key), `lot` and `form` (edible fraction, preparation and moisture basis). Each requires its own `verified: true`, `source` and `verifiedBy` review identifier.
- `composition` specifies the exact `compound`, a positive quantified `mgPerKg` and `kind`. Use `lab` for a lot assay, or `reference` for a reviewed estimate applicable to that lot. Keep non-detects unquantified.
- `harvest` needs a Pacific `date` (YYYY-MM-DD), `foodReviewed: true` for a lot cleared by independent review, `edibleKg`, `protected` and `field` (numeric field ID or null for protected batches). Supply verified `harvestedAcres` for per-acre output and `servingGrams` for per-serving output. The selected year, site and scenario constrain display. No acreage is inferred from the map.

For each lot, multiply mg/kg by edible kg divided by harvested acres, or by serving grams divided by 1,000. Those outputs are calculated even when concentration is lab-measured. The scenario control cannot establish verification or authorize food use.

## Circaevum clocks

Choose **Circaevum clocks** under **Tools & sources** or add `?clocks` before the map hash. All five faces track a single Pacific instant. Select a small clock to enlarge it. Drag the 2D dial, scrub the current cycle, enter a date and time or use playback. **Now** resumes the live clock. **Back to atlas** or Escape returns to the same map and lot selection.

In **Seasons**, turn on **Crop rotation** to see the selected field’s crop for the year. In 3D each turn shows its own crop. The field selector and crop colors are shared with the separate three-year **Crop rotation** clock. The bands identify planning years. Planting and harvest dates depend on field conditions.

Phase zero is at the bottom. Time runs counterclockwise. The calendar uses one tick per local day, including February 29 in leap years. Subday steps use elapsed time. Day and week steps preserve wall time across daylight saving changes. A skipped spring hour advances to the next hour. The UTC offset distinguishes the two occurrences of the repeated hour in autumn.

In **3D**, drag to rotate, set **Turns** to 1–8, and use **W / S** to move along the time axis. Each helix includes the selected cycle and as many earlier cycles as the available data allow. The vertical spacing represents normalized cycle progress. It has no terrain or water depth units.

| Clock | Data and interpretation |
| --- | --- |
| Seasons | The outer band marks meteorological seasons. Blue bars show monthly precipitation in inches and the gold line joins monthly mean temperatures in °F. Both repeat the 1991–2020 normals for [Port Townsend USC00456678](https://www.ncei.noaa.gov/data/normals-monthly/1991-2020/access/USC00456678.csv), transcribed from the [station summary](https://plainclimate.com/city/port-townsend-wa). Select a green dot or a date to see which fields met the winter Sentinel-2 water threshold. The 2D dial folds all seven dates onto the calendar. The helix puts each on its own year. |
| Local day | Sunrise and sunset near 47.98° N, 122.77° W, estimated at a flat horizon using [NOAA solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). |
| Lunar phase | Approximate elongation and illuminated fraction from the leading periodic terms in Meeus, *Astronomical Algorithms*, chapter 48. Tests compare against [NASA phase times](https://eclipse.gsfc.nasa.gov/phase/phases2001.html). |
| Coastal tide | Predicted lows and highs at [NOAA 9444900, Port Townsend](https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9444900). The clock interpolates phase separately for the rise and fall. Heights apply only to the labeled extremes at the marine station. The clock cannot estimate creek stage, farm flooding or current direction. |
| Crop rotation | The 2027–29 proposals in the [field plan](docs/Shorts-Farm-Field-Plan.html) for Fields 11 and 19 assume suitable conditions and prior crops. A selected trial field on the farm sets the initial strip. Dates outside the proposed window repeat the template for comparison only. |

The December 22, 2026 snapshot uses the field plan’s November–April 2019–26 detections. Each date groups all fields meeting the existing 20 m cell screen (at least 80% usable coverage and at least three water cells covering 5% or more). The marker uses the middle of that calendar day. Selecting a date keeps the time of day. Cloud cover, vegetation and repeated passes prevent converting these dates into flood frequencies.

The offline tide reference includes 1,379 complete low-to-low cycles from the [2026](https://perigeetides.com/tides/washington/port-townsend-9444900/2026) and [2027](https://perigeetides.com/tides/washington/port-townsend-9444900/2027) Perigee tables of NOAA predictions. Times were converted from Pacific time to UTC and heights rounded to 0.1 ft above mean lower low water (MLLW). The dial is unavailable outside those cycles. To refresh the table, use the NOAA query in `scripts/pack-tides.cjs` and replace the epoch and pairs in `docs/tide-reference.js`. Update the coverage labels and tests together.

## Planning controls

- Select a numbered field to inspect it. **Multi-select** turns field numbers, map badges and field polygons into toggles for one estimate on the relief map or 3D terrain. Dark green marks selected fields. Turn multi-select off to inspect individual fields again. The estimate stays in memory for the current page.
- **All 21** replaces the field selection with every numbered field. **In buffer** selects the whole fields touched by the current stream buffer. These shortcuts keep separately selected sites and refuse changes that would double-count land. The group stays fixed when you adjust the width, so the same fields can be compared across scenarios.
- The field table compares full acreage, the buffer footprint and the remaining area at the field rate. Turning on **FEMA Zone A** also shows the union and the area outside both layers. The area prices are alternative scenarios. Only whole selected lots enter the main total. **Estimate CSV** includes per-field and subtotal amounts, monthly and annual, using the active width and channels.
- Choose **Sites & land** to inspect yards and building envelopes. Each of three building envelopes has a separate yard option. Use **Add lot** to include one in the estimate.
- **Select all floodplains & buffers** enables FEMA and mapped river and stream centerlines, restoring 150 ft if the buffer was off. On the farm it replaces the selected lots with all numbered fields touched by either layer. The set follows changes to the width, channels or FEMA checkbox until a lot is added or removed manually. The full-lot estimate and the estimate for the affected portion are alternatives. Adding them would double-count acres.
- Open **Watersheds** in the index and choose **Chimacum Creek**. In the other landscape views, click the map and use the full drainage link for that point. In **Watersheds**, select a numbered map marker, boundary, list entry or dropdown item. **Show all 14** fits the study area. These views also work on 3D terrain.
- Other routes include #valley, #estuary, #peninsula and #coast. The map URL specifies the extent and drainage selection. It does not encode a lease quote.

### Monthly scenario

| Category | Rate | Measured quantity |
| --- | ---: | --- |
| Fields | $12.50/ac | Traced field acres |
| Nearby land | $0.07/ft² | Estimated open yard or a smaller entered area |
| Building envelope | $0.10/ft² | Gross mapped envelope |

A yard subtracts fields, ponds, lagoon and mapped historical structure footprints from its envelope. No separately surveyed yard parcels were available. Selecting intersecting lots is blocked for overlaps above one square foot. Unpriced features such as ponds and historical outlines are excluded. The [Port’s Exhibit 7](https://portofpt.com/wp-content/uploads/7.-Current-Tenants-and-Rates1.pdf) refers to building square footage. The gross envelope assumption here can produce much larger prices. A quote is a planning scenario and establishes neither availability nor terms.

Computations use full precision before display rounding. A monthly total may differ by a cent from the sum of rounded line items. Mapped field areas can differ from the Port’s approximate acreages.

### Geography and limits

The farm boundary covers seven Jefferson County parcels. Field and feature polygons are approximate tracings from the Port’s Farm Plan. Distances use NAD83 / UTM zone 10N in meters. Buffer widths run from 0 to 300 ft per side in 25 ft increments. The calculations intersect the actual polygons before display simplification. The union equals flood area plus buffer area minus the intersection. Buffers measure distance from stream centerlines and cannot predict depth, flooding frequency or regulatory setbacks.

The 14 study areas aggregate 24 historical [Hood Canal Coordinating Council catchments](https://services.arcgis.com/grGantog6t6Ry3Fi/arcgis/rest/services/Watershed_Polygons/FeatureServer/9) from the July 2015 source. Twenty touch the original peninsula map. Four additional catchments cover the headwaters and downstream reaches needed to complete Snow and Jimmycomelately creeks. Coastal groups and islands can have several outlets. A watershed indicates surface drainage. It cannot establish the source of a particular flood or delineate a groundwater basin.

The watershed view clips the [FEMA National Flood Hazard Layer](https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28) special flood hazard areas and [USGS NHD](https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/6) stream and river centerlines to these drainage areas. The 2026-12-22 regional query included 383 FEMA records. Flood acres use a dissolved hazard footprint intersected with each drainage polygon and include coastal flood hazard. The farm uses its higher-detail Zone A geometry. Consult the [Flood Map Service Center](https://msc.fema.gov/portal/home) for current effective maps. The atlas includes additional imagery, sources, dates and caveats in **Sources & limits**.

## Maintenance

See [AGENTS.md](AGENTS.md) for the source layout, data conventions and browser checks.

Run the checks with Node.js 20 or newer. To create an optional offline copy, run the second command. This file embeds the local assets. External reference links still require internet access.

~~~sh
node --test tests/*.test.cjs
node scripts/standalone.cjs Chimacum-LiDAR.html
~~~

- docs/index.html, atlas.css and planning.css define the layout. atlas.js handles map interaction, controls, Three.js and WebXR. pricing.js holds the monthly rate model, planning.js manages lot selection, and watersheds.js handles the wider drainage map.
- docs/cycles.js holds the time and phase calculations. clock-dial.js projects the circles and helices onto Canvas. clocks.js and clocks.css provide the controls and layout. The offline export includes these files and the tide table.
- docs/data/farm.json includes main stem intersections, lot geometries and overlaps. tributaries.json adds all-stream intersection arrays in matching feature order. watersheds.json stores SVG paths and summary statistics. Regional layers use the same horizontal coordinate system.
- terrain.bin contains gzipped valley and peninsula grids, their land cover arrays, then the farm grid. The separate drainages.bin loads on demand. Each terrain grid stores unsigned little-endian 16-bit decimeters plus one, followed by unsigned 8-bit hillshade. The 2,200 × 2,200 drainage grid starts at easting 490000 and northing 5335000 and samples [USGS 3DEP](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) every 17.5 m.
- Three.js r170 is vendored under its [MIT license](docs/assets/THREE-LICENSE.txt). The datasets retain their respective source terms.

### Rebuild the farm concept

Edit the template, styles and JavaScript in `concept/`. Run `node concept/tools/build.cjs` from the repository root to rebuild the self-contained HTML, SVG timeline, calendar and Circaevum JSON. The build embeds the existing PDF.

When the timeline changes, check the date labels in `concept/tools/timeline.cjs` against `concept/data.js`. Regenerate the SVG and PDF before embedding them. The PDF script needs PyMuPDF and the macOS supplemental Arial, Arial Bold and Georgia fonts.

~~~sh
(
  cd concept &&
  node tools/timeline.cjs &&
  python3 tools/print.py &&
  node tools/build.cjs
)
~~~

Open the rebuilt concept and compare its visible timeline with the downloadable PDF and calendar.

## Cycling on the Quimper Peninsula

Use Peninsula or Waterfront, then **Cycling**. The same linework appears on the relief map and terrain. Select a line for the agency, source feature ID, route type and available surface or road details. Ordinary gray street connections are optional. Use the zoom menu for Port Townsend, Discovery and Rainier, Larry Scott, Rick Tollefson or Old Gardiner Road.

The December 22, 2026 snapshot in `docs/data/cycling.json` records the source service URLs and feature IDs. The 614 features include overlapping inventories, split segments and both directions on some streets. Do not sum them for mileage. To refresh the inventory, request lines in NAD83 / UTM zone 10N, clip to easting 502200–523000 and northing 5311600–5340200, simplify within 1.3 m, and store path coordinates as (easting − 502200) / 13 and (5340200 − northing) / 13.

- Jefferson County trails require affirmative bicycle access. Omit duplicates, proposed work and known closures. Check the [trail alerts](https://olympicdiscoverytrail.org/explore/trail-alerts/) and [Anderson Lake](https://parks.wa.gov/find-parks/state-parks/anderson-lake-state-park) before restoring the extension or park trails.
- Port Townsend layers 1, 3 and 9 supply the čičməhán bike route, existing connected streets and inventoried bike facilities. Street names inferred from proximity are hints.
- WSDOT layer 6 supplies existing facilities including SR 20 bike lanes and the shared section of the Larry Scott route. The short shared segment is cut out of the continuous path. Old Gardiner Road uses county centerlines on the [eastern Olympic Discovery Trail](https://olympicdiscoverytrail.org/explore/trail-segments/east-end/). Gaps that require using US 101 are intentional. This inventory does not rate route safety or provide navigation.

## Field plan

Farm links to [Short’s Farm field plan](docs/Shorts-Farm-Field-Plan.html), a self-contained companion with selectable management zones, pilot strips, observations, source links and a monitoring proposal. The standalone generator also embeds it for offline use. The pilot map is a planning exercise. Access, flood levels and cropping history require field confirmation.
