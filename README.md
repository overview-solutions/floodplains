# Floodplains

An interactive relief and 3D atlas of Short’s Family Farm, Chimacum Creek and the Quimper Peninsula. The static site starts at the farm. It includes field estimates, FEMA flood hazard, stream buffers, drainage boundaries, land cover, habitat, groundwater observations and LiDAR download links.

## Local preview

On macOS, double-click [Start-Floodplains.command](Start-Floodplains.command). The launcher requires Python 3.9 or newer and opens the farm atlas. Keep its Terminal window open while exploring. Press **Control-C** in that window to stop the server.

| View | Default local URL |
| --- | --- |
| Short’s Family Farm | [Farm atlas](http://127.0.0.1:8794/#farm) |
| Chimacum Creek | [Full watershed](http://127.0.0.1:8794/#watersheds/chimacum) |
| Quimper Peninsula | [Regional atlas](http://127.0.0.1:8794/#peninsula) |
| Pilot strips and monitoring | [Field plan](http://127.0.0.1:8794/Shorts-Farm-Field-Plan.html) |
| Original design and RFP timeline | [Local concept](http://127.0.0.1:8794/Shorts-Farm.html) |

To leave another preview running on port 8794, run this from the repository root. It picks a free port and prints the links without opening a browser.

~~~sh
./Start-Floodplains.command --port 0 --no-browser
~~~

Use the printed `127.0.0.1` address. The launcher rejects `localhost`. Browser storage is specific to each browser and origin, including the port.

The [concept](concept/) directory preserves the Workbench model, RFP schedule, downloadable timeline and optional local Circaevum connection. You can also open [Shorts-Farm.html](concept/Shorts-Farm.html) directly. Review internal planning targets before sharing the repository. Only [docs](docs/) is published to Pages.

For a preview limited to the Pages site, run the following command from the repository root.

~~~sh
python3 -m http.server 18794 --bind 127.0.0.1 --directory docs
~~~

Open [the farm](http://127.0.0.1:18794/#farm), [Chimacum Creek](http://127.0.0.1:18794/#watersheds/chimacum) or [all watersheds](http://127.0.0.1:18794/#watersheds). The old Chimacum-LiDAR.html URL redirects to the same application. Use a modern browser with gzip DecompressionStream support. The 3D view requires WebGL 2. WebXR additionally depends on a compatible headset and secure origin.

## GitHub Pages

The publish directory is **docs** on **main**. All application and data paths are relative. The website needs no package installation, server process, API key or build step.

1. Push the reviewed main branch to the GitHub repository when ready to publish.
2. Under Settings → Pages → Build and deployment, choose **Deploy from a branch**, **main** and **/docs**, then save.
3. Once deployment completes, check the [project site](https://overview-solutions.github.io/floodplains/), [farm](https://overview-solutions.github.io/floodplains/#farm) and [watershed deep link](https://overview-solutions.github.io/floodplains/#watersheds/chimacum). These addresses assume the default project domain.

The dotfile in docs disables Jekyll processing. Files in docs are delivered to visitors, including the terrain, public reference data and default pricing assumptions. Confirm source attribution and redistribution terms before public release. See [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Planning controls

- Select a numbered field or choose **Sites & land**. Each of three building envelopes has a separate yard option. Add lots to see monthly totals and export an estimate CSV. Selection stays in memory for the current page.
- **Select all floodplains & buffers** enables FEMA and mapped river and stream centerlines, restoring 150 ft if the buffer was off. On the farm it replaces the selected lots with all numbered fields touched by either layer. The set follows changes to the width, channels or FEMA checkbox until a lot is added or removed manually. The full-lot estimate and the estimate for the affected portion are alternatives. Adding them would double-count acres.
- **Full watershed** opens Chimacum Creek from the farm. In the other landscape views, click the map and use the full drainage link for that point. In **Watersheds**, select a numbered map marker, boundary, list entry or dropdown item. **Show all 14** fits the study area. These views also work on 3D terrain.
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
