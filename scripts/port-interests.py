"""Refresh the public Port assessment and state management overlays (Python 3.9+).

Run python3 scripts/port-interests.py from the repository root. Review the diff
and the corresponding Port and DNR records before adopting a new snapshot.
The reviewed PIN groups identify facilities for navigation, not legal estates.
Do not include mail, taxpayer, employee or valuation details in the output.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
import json
import math
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import urlopen

COUNTY = 'https://gisweb.jeffcowa.us/server/rest/services/OpenData/TaxParcelsStatePlane/MapServer/6'
AQUATICS = 'https://gis.dnr.wa.gov/site3/rest/services/Aquatics/AQ_ENC_Public_Prod/MapServer/'
PORT = 'PORT OF PORT TOWNSEND'
CONTRACT = 'C2000080014'
EXCLUDED = '001284022'  # Airport hangar improvements only.
GROUPS = {
    'shorts_farm': '901224001 901233002 901233008 901233010 901233011 901262002 901262003',
    'herb_beck': ('702251013 702251019 702254001 702254008 702254009 '
                  '702254011 702254013 702254014 702254017 702254022'),
    'airport': ('001283013 001283021 001283022 001283024 001284006 001294029 '
                '001321026 001321041 001321044 001331002 001331005 001331006 '
                '001331009 001331010 001331011 001331012 001331014 001331016 '
                '001331017 001331018 001331019 001332001 001332004 001332013 '
                '001332017 001334041 001335004 001342009 001342014'),
    'point_hudson': '001013001 001013002 989704501 989705201',
    'boat_haven': ('001104002 001104010 001104011 001104017 001113001 001113002 '
                   '948301003 957602401 957602501 957607201 957607203 957616101'),
    'quincy': '989700612',
    'hadlock': '989400701',
    'mats_mats': '978900090',
    'gardiner': '002273039',
}
PMA = {'Parcel 1, Port Hadlock': 'hadlock', 'Parcel 2, Point Hudson': 'point_hudson',
       'Parcel 3, Boat Haven': 'boat_haven'}


def query(url, where, fields, geometry=True):
    params = dict(f='json', where=where, outFields=fields, returnGeometry=str(geometry).lower(), outSR=26910)
    if geometry:
        params['geometryPrecision'] = 3
    with urlopen(url + '/query?' + urlencode(params), timeout=40) as response:
        data = json.load(response)
    if data.get('exceededTransferLimit') or 'error' in data or not data.get('features'):
        raise ValueError(f'Incomplete response from {url}: {data.get("error")}')
    if geometry and data['spatialReference']['wkid'] != 26910:
        raise ValueError('Unexpected projection')
    return data['features']


def geometry(record):
    # ArcGIS exterior rings are clockwise. Preserve separate parts and holes.
    # This snapshot has no multipart features with holes. Stop if that changes.
    parts, holes = [], []
    for ring in record['geometry']['rings']:
        if len(ring) < 4 or ring[0] != ring[-1] or not all(
                500000 < x < 530000 and 5290000 < y < 5340000 for x, y in ring):
            raise ValueError('Unclosed or out-of-area ring')
        twice_area = math.fsum((x1-x0)*(y1+y0) for (x0, y0), (x1, y1) in zip(ring, ring[1:]))
        if not twice_area:
            raise ValueError('Zero-area ring')
        (parts if twice_area > 0 else holes).append(ring[::-1])
    if not parts or (len(parts) > 1 and holes):
        raise ValueError('Review changed ring hierarchy')
    if len(parts) == 1:
        return {'type': 'Polygon', 'coordinates': parts + holes}
    return {'type': 'MultiPolygon', 'coordinates': [[p] for p in parts]}


def index(rows, key, expected):
    by_key = {r['attributes'][key]: r for r in rows}
    changes = set(expected) ^ set(by_key)
    if len(by_key) != len(rows) or changes:
        raise ValueError(f'Duplicate or changed {key}. Review membership: {changes}')
    return by_key


def snapshot(county, areas, contracts, as_of):
    sites = {pin: site for site, pins in GROUPS.items() for pin in pins.split()}
    parcels = index(county, 'PIN_STRING', [*sites, EXCLUDED])
    polygons = index(areas, 'SITE_ID', PMA)
    ledger = index(contracts, 'SITE_ID', PMA)
    dates = {datetime.fromtimestamp(r['attributes']['Down_Date']/1000, timezone.utc).date().isoformat()
             for r in county}
    if len(dates) != 1 or 'IMPS ONLY' not in parcels[EXCLUDED]['attributes']['Legal_Desc']:
        raise ValueError('Review assessor dates and exclusion')
    features = []
    for pin, site in sorted(sites.items()):
        row = parcels[pin]
        attrs = row['attributes']
        if attrs['Owner_Name'] != PORT or 'IMPS ONLY' in attrs['Legal_Desc']:
            raise ValueError('Review county owner or improvement classification')
        tidal = bool(re.search(r'\bTL\b|TIDELAND', attrs['Legal_Desc'] + ' ' + attrs['LU_Desc'], re.I))
        features.append(dict(id='pin-' + pin, site=site, kind='parcel', source='county',
                             pin=pin, name=attrs['LU_Desc'].split(' - ', 1)[-1],
                             tideland=tidal, geometry=geometry(row)))
    for name, site in PMA.items():
        row = polygons[name]
        attrs = ledger[name]['attributes']
        if (attrs['BUSINESS_PARTNER_NM'] != PORT or attrs['CONTRACT_NO'] != CONTRACT
                or row['attributes']['CONTRACT_NO'] != CONTRACT):
            raise ValueError('Review aquatic rights holder and agreement')
        features.append(dict(id='pma-' + site, site=site, kind='pma', source='dnr', name=name,
                             contract='20-080014', objectId=row['attributes']['OBJECTID'],
                             tideland=True, geometry=geometry(row)))
    return dict(
        crs='EPSG:26910', units='m', asOf=as_of,
        method='ArcGIS outSR 26910, 0.001 m serialization. Original polygon parts and holes retained. '
               'Site groups are for navigation. No boundary survey, title certification, use rights or lease offer.',
        sources={
            'county': dict(url=COUNTY, date=dates.pop(), name='Jefferson County tax parcels',
                           confidence='County GIS • assessment records only',
                           note='Owner ID 25026, Port of Port Townsend. Excludes airport improvements PIN 001284022. '
                                'A tideland flag identifies a TL or tideland reference in the county record. '
                                'The polygon may include land and does not trace a tidal limit.'),
            'dnr': dict(url=AQUATICS + '25', date=as_of, name='Washington DNR • Port management areas',
                        confidence='Agency polygons • verify current term',
                        note='Retrieval date. State-owned aquatic lands. DNR lists PMA 20-080014, but its '
                             'use record and historical amendments differ on end dates. Verify the signed term.',
                        agreementSource='https://dnr.wa.gov/sites/default/files/2025-12/aqr_ports_31_agree.pdf',
                        termSource='https://portofpt.com/wp-content/uploads/20210811-Comm-Mtg-Pkt.pdf#page=32',
                        partnerSource=AQUATICS + '1')
        }, features=features)


if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=3) as pool:
        county = pool.submit(query, COUNTY, 'Owner_ID=25026',
                             'PIN_STRING,Owner_Name,LU_Desc,Legal_Desc,Down_Date')
        areas = pool.submit(query, AQUATICS + '25', f"CONTRACT_NO='{CONTRACT}'", 'OBJECTID,CONTRACT_NO,SITE_ID')
        contracts = pool.submit(query, AQUATICS + '1', f"BUSINESS_PARTNER_NM='{PORT}'",
                                'SITE_ID,CONTRACT_NO,BUSINESS_PARTNER_NM', False)
        data = snapshot(county.result(), areas.result(), contracts.result(), date.today().isoformat())
    output = Path(__file__).resolve().parents[1] / 'docs/data/port-interests.json'
    output.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'Wrote {len(data["features"])} features to {output}')
