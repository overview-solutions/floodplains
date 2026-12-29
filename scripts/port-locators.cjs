'use strict';

// Regional orientation only. These are landmarks, not footprints, parcel centroids,
// navigational coordinates or evidence of title. Reviewed 2026-12-29. Dates refer
// to the source edition where identifiable, null means undated.
// Published coordinates rounded to decimal degrees (WGS84). Three sites use the
// existing peninsula grid in overlays.json[1]. Convert (x,y) to EPSG:26910 meters
// (502200 + 13x, 5340200 - 13y), then transform to EPSG:4326 with PROJ.
const PORT_LOCATORS = {
  shorts_farm: {
    lat: 47.9847, lon: -122.7762,
    url: 'https://portofpt.com/wp-content/uploads/4.-Shorts-Farm-Fields.pdf',
    date: '2024-07',
    note: 'Existing atlas farm label inside the mapped parcel group. The Port field plan provides site context.'
  },
  herb_beck: {
    lat: 47.8010, lon: -122.8653,
    url: 'https://portofpt.com/quilcene/',
    date: null,
    note: 'Port marina reference at 47°48.06′ N, 122°51.92′ W. Marks the water approach in Quilcene Bay.'
  },
  boat_haven: {
    lat: 48.1065, lon: -122.7710,
    url: 'https://portofpt.com/boat-haven-marina/',
    date: null,
    note: 'Port marina reference at 48°6.389′ N, 122°46.257′ W. The industrial park extends inland.'
  },
  point_hudson: {
    lat: 48.1160, lon: -122.7503,
    url: 'https://portofpt.com/wp-content/uploads/Point-Hudson-Permit-Dwgs-6-21-191.pdf#page=1',
    date: '2019-06',
    note: 'Project locator from the Port’s Point Hudson breakwater permit drawings, cover sheet.'
  },
  airport: {
    lat: 48.0538, lon: -122.8106,
    url: 'https://www.airnav.com/airport/0S9',
    date: '2026-12-24',
    note: 'FAA airport reference point for 0S9 via AirNav. Adjacent land is not delineated.'
  },
  fort_worden_beach: {
    // Fig. III-19 scale bar. Shore roughly 60 m east, 215 m north of
    // W St × Walnut St (1185.7,711.1) on the Jefferson County road overlay.
    lat: 48.1335, lon: -122.7624,
    url: 'https://portofpt.com/wp-content/uploads/CSHI-2020-Update-Final.101420.pdf#page=61',
    date: '2020-10',
    note: 'Approximate beach location south of the science pier. Matched Port figure III-19 to W and Walnut streets. Allow for tens of meters of uncertainty.'
  },
  union_wharf: {
    lat: 48.1135, lon: -122.7558,
    url: 'https://mapcarta.com/39608862',
    date: null,
    note: 'Mapcarta pier locator at the end of Taylor Street. Approximate public landmark.'
  },
  city_dock: {
    lat: 48.1150, lon: -122.7528,
    url: 'https://www.geonames.org/12573837/port-townsend-city-dock.html',
    date: '2023-10-04',
    note: 'GeoNames pier record 12573837 at Madison Street. Marker identifies the dock only.'
  },
  quincy: {
    // Waterfront end of the Quincy St centerline in overlays.json[1].roads (1239.1,854.6).
    lat: 48.1148, lon: -122.7540,
    url: 'https://portofpt.com/wp-content/uploads/CSHI-2020-Update-Final.101420.pdf#page=65',
    date: '2020-10',
    note: 'County road endpoint at the foot of Quincy Street, matched to Port figure III-21. Approximate shore reference for the former dock.'
  },
  gardiner: {
    lat: 48.05736, lon: -122.91726,
    url: 'https://portofpt.com/wp-content/uploads/2.-Gardiner-Appendices.pdf#page=126',
    date: null,
    note: 'Launch location in the Port’s Gardiner appendices. The marker does not define the easement.'
  },
  hadlock: {
    lat: 48.0334, lon: -122.7523,
    url: 'https://response-jtti.s3.us-west-2.amazonaws.com/wp-content/uploads/sites/5/2021/05/24153725/AI_GRP_ResponseStrategiesandPriorities.pdf#page=185',
    date: '2017-06',
    note: 'Admiralty Inlet Geographic Response Plan launch BL-AI-05.1. Historical location only. Verify current facilities.'
  },
  mats_mats: {
    lat: 47.9506, lon: -122.6860,
    url: 'https://response-jtti.s3.us-west-2.amazonaws.com/wp-content/uploads/sites/5/2021/05/24153725/AI_GRP_ResponseStrategiesandPriorities.pdf#page=197',
    date: '2017-06',
    note: 'Admiralty Inlet Geographic Response Plan launch BL-AI-21.1. Historical location on the southeast shore of Mats Mats Bay.'
  }
};
module.exports = PORT_LOCATORS;
