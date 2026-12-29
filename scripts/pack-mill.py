"""Refresh the fixed January–November 2026 Port Townsend Paper snapshot.

Run python3 scripts/pack-mill.py with Python 3.9+. Review revisions before
publishing. Daily values come from Ecology's notice, not the monthly API.
"""
from datetime import date, datetime
import json
import math
from pathlib import Path
from urllib.request import urlopen

OUTPUT = Path(__file__).resolve().parents[1] / 'docs/data/mill-water.json'
PERMIT = 'WA0000922'
REGISTRY = '110000490326'
MONTHS = [f'2026-{m:02d}' for m in range(1, 12)]
SOURCES = {
    'echo': ('https://echodata.epa.gov/echo/eff_rest_services.get_effluent_chart'
             '?p_id=WA0000922&start_date=01/01/2026&end_date=12/01/2026&output=JSON'),
    'notice': 'https://apps.ecology.wa.gov/paris/DownloadDocument.aspx?id=648280#page=6',
    'permit': 'https://fortress.wa.gov/ecy/industrial/UIPermit/ViewDocument.aspx?DocumentId=690#page=10',
    'facility': 'https://apps.ecology.wa.gov/facilitysite/FacilitySite/FacilitySiteReport?FacilitySiteId=34516979',
    'paris': 'https://apps.ecology.wa.gov/paris/FacilityDetails.aspx?FacilityId=34516979',
    'factSheet': 'https://fortress.wa.gov/ecy/industrial/UIPermit/ViewDocument.aspx?DocumentId=691#page=9',
}
# Select the reported quantities and their own limits. ECHO's standardized
# units for mass are kg/day, so never mix DMRValueStdUnits with lb/day.
# key: label, monitoring point, parameter, statistic, unit, value type, maximum
METRICS = {
    'bod': ('Five-day biochemical oxygen demand', '001A', '00310', 'MO AVG', 'lb/d', 'Q1', 4913),
    'tss': ('Total suspended solids', '001A', '00530', 'MO AVG', 'lb/d', 'Q1', 8398),
    'do': ('Dissolved oxygen', '001A', '00300', 'MO AVG', 'mg/L', 'C2', None),
    'ammonia': ('Ammonia as nitrogen', 'NUTR', '00610', 'Single Rdg', 'mg/L', 'C1', None),
    'phosphorus': ('Total phosphorus as P', 'NUTR', '00665', 'Single Rdg', 'mg/L', 'C1', None),
}
# Ecology Notice of Penalty 24781, September 14, 2026, Table 1, PDF page 6.
# Only the reported exceedances, not a continuous series or a monthly sum.
DAILY = [
    ('2026-04-08', 'bod', 12566, 9477),
    ('2026-04-09', 'bod', 12830, 9477),
    ('2026-04-09', 'tss', 17874, 16518),
    ('2026-04-10', 'tss', 21258, 16518),
    ('2026-04-12', 'tss', 21854, 16518),
    ('2026-04-14', 'tss', 18732, 16518),
]


def series(features, spec):
    label, point, code, stat, unit, kind, limit = spec
    reports = {}
    for feature in features:
        if feature['PermFeatureNmbr'] != point:
            continue
        for parameter in feature['Parameters']:
            if parameter['ParameterCode'] != code or parameter['MonitoringLocationCode'] != 'P':
                continue
            for row in parameter['DischargeMonitoringReports']:
                if (row['StatisticalBaseDesc'], row['LimitUnitDesc'], row['LimitValueTypeCode']) != (stat, unit, kind):
                    continue
                month = datetime.strptime(row['MonitoringPeriodEndDate'], '%d-%b-%y').strftime('%Y-%m')
                if month not in MONTHS:
                    continue
                key = (point, code, month)
                if month in reports:
                    raise ValueError(f'Ambiguous DMR record for {key}')
                expected = ('<=', str(limit)) if limit is not None else (None, None)
                if (row['LimitValueQualifierCode'], row['LimitValueNmbr']) != expected:
                    raise ValueError(f'Review changed permit terms for {key}')
                value = None
                if not row.get('NODICode') and row.get('DMRValueNmbr') is not None and row['DMRValueQualifierCode'] == '=':
                    if row['ValueTypeCode'] != kind or row['DMRUnitDesc'] not in (None, unit):
                        raise ValueError(f'Review changed DMR units for {key}')
                    value = float(row['DMRValueNmbr'])
                    if not math.isfinite(value) or value < 0:
                        raise ValueError(f'Unexpected DMR value for {key}')
                reports[month] = (value, row.get('DMRValueId'))
    if not reports:
        raise ValueError(f'Missing ECHO series for {point} {code} {stat} {unit}')
    values, ids = zip(*(reports.get(month, (None, None)) for month in MONTHS))
    result = dict(label=label, point=point, code=code, unit='lb/day' if unit == 'lb/d' else unit,
                  statistic='Monthly average' if stat == 'MO AVG' else 'Single reading',
                  values=list(values), dmrValueIds=list(ids))
    if limit is not None:
        result['limit'] = limit
    return result


def snapshot(data, as_of):
    if data['Message'] != 'Success' or data['SourceId'] != PERMIT or data['RegistryId'] != REGISTRY:
        raise ValueError('Unexpected EPA facility or permit response')
    return {
        'asOf': as_of,
        'permit': PERMIT,
        'facility': dict(name='Port Townsend Paper Corporation', registryId=REGISTRY,
                         ecologyId='34516979', lat=48.094076, lon=-122.796979),
        'outfalls': {
            '001': dict(lat=48.08826, lon=-122.79466, description='Combined discharge to Port Townsend Bay from 001A and sanitary treatment 005.'),
            '003': dict(lat=48.09233, lon=-122.79598, description='Separate unused seawater overflow.'),
        },
        'coordinates': 'Approximate decimal degrees, NAD83/WGS84. Ecology facility locator and permit S1.A. PARIS and the permit agree on 001. The fact sheet lists it about 33 m farther north.',
        'months': MONTHS,
        'series': {key: series(data['PermFeatures'], spec) for key, spec in METRICS.items()},
        'daily': [dict(date=d, metric=k, value=v, limit=limit) for d, k, v, limit in DAILY],
        'dailySource': 'Ecology notice 24781, 14 September 2026, Table 1. Six daily maximum exceedances at 001A, in lb/day, across five April dates.',
        'caveats': [
            'EPA ECHO discharge monitoring reports by month. The aerated stabilization basin outlet 001A is upstream of marine discharge 001. NUTR identifies nutrient monitoring at 001A.',
            'Compare monthly and daily loads only with limits for the same statistic. An average can hide daily excursions.',
            'Nutrient values are individual reported readings. October and November repeat across multiple parameters. Check original records before treating them as independent.',
            'A null indicates missing or qualified data. No paired effluent flow is included for calculating nutrient loads.',
            'These records cannot establish present compliance, bay water quality, a plume boundary or a cause of kelp change.',
        ],
        'sources': SOURCES,
    }


if __name__ == '__main__':
    with urlopen(SOURCES['echo'], timeout=60) as response:
        result = snapshot(json.load(response)['Results'], date.today().isoformat())
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False)+'\n', encoding='utf-8')
    print(f'Wrote {OUTPUT.name} for {len(MONTHS)} reporting months and {len(DAILY)} daily exceedances')
