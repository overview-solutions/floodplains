"""Build the offline kelp history and point observations. Python 3 + pyproj."""
from pathlib import Path
import json
import subprocess
from pyproj import Transformer

base = 'https://services.arcgis.com/4x406oNViizbGo13/arcgis/rest/services/WA_State_Floating_Kelp_Inventory_1989_2024/FeatureServer/6'
cache = Path('scratch/nearshore/geo6.json')
if not cache.exists():
    cache.parent.mkdir(exist_ok=True, parents=True)
    params = ['geometry=511900,5331000,518900,5333700', 'geometryType=esriGeometryEnvelope',
              'inSR=26910', 'outSR=26910', 'outFields=*', 'f=geojson', 'where=1=1',
              'spatialRel=esriSpatialRelIntersects', 'geometryPrecision=2']
    subprocess.run(['curl','-fsSLG',base+'/query',*[v for p in params for v in ('--data-urlencode',p)],'-o',cache],check=True)
data = json.loads(cache.read_bytes())
assert data['crs']['properties']['name'] == 'EPSG:26910'
assert len(data['features']) == 10
# Keep whole intersecting map sheets. Local offsets retain centimeter serialization.
# No legal boundaries, area estimates, or derived canopy biomass.
origin = [510000,5334000]
bands = [[] for _ in range(5)]
sheets = set()
for feature in data['features']:
    props = feature['properties']
    k = props['prop_bull_kelp']
    assert feature['geometry']['type']=='MultiPolygon' and 1<=k<=5
    sheets.add((props['map_index_1'],k))
    for polygon in feature['geometry']['coordinates']:
        for ring in polygon:
            assert len(ring)>=4 and ring[0]==ring[-1]
            bands[k-1].append([[round((x-origin[0])*100),round((origin[1]-y)*100)] for x,y in ring])
assert sheets=={(s,k) for s in ('1.1','1.2') for k in range(1,6)}
# Jefferson MRC 2023 report, p.29, water-quality waypoints. The same number
# on different dates does not indicate a fixed station. Handheld GPS assumed WGS84.
survey = {
    '2023-07-15':[
        (-122.78063,48.14414,11.5,11.5,7.9,30.7),(-122.77625,48.14462,13.5,11.5,7.8,30.7),
        (-122.77304,48.14419,10.9,11.5,7.7,30.8),(-122.77617,48.14391,2.75,12.1,10.4,30.8)],
    '2023-08-12':[
        (-122.78055,48.14424,13.8,11.8,8.25,31.0),(-122.77759,48.14527,22.5,11.8,8.2,31.0),
        (-122.77338,48.14449,14.2,11.8,8.6,31.1),(-122.77599,48.14389,4.2,12.3,8.2,31.0),
        (-122.78065,48.1436,5.75,12.5,8.81,30.9)]
}
tr = Transformer.from_crs(4326,26910,always_xy=True)
def locate(lon,lat):
    return [round(m,1) for m in tr.transform(lon,lat)]
out = dict(crs='EPSG:26910',source=base,reviewed='2026-12-29',origin=origin,
           units='centimeters east and south of origin for rings, absolute meters for xy',
           bands=bands,labels=['<20%', '20–40%', '40–60%', '60–80%', '>80%'],
           surveySource='https://www.jeffersonmrc.org/media/21086/q4_t38_yr2-bullkelpprojectsummary.pdf#page=29',
           surveys={date:[dict(n=i+1,lon=x,lat=y,xy=locate(x,y),depthFt=d,tempC=t,doMgL=o,salPpt=s)
                          for i,(x,y,d,t,o,s) in enumerate(rows)] for date,rows in survey.items()},
           # Ecology PARIS FSID 34516979, permit S1.A and NOAA WCRO-2022-00978.
           points=dict(mill=locate(-122.796979,48.094076),outfall=locate(-122.79466,48.08826),
                       skunk=locate(-122.750534,48.032894)))
Path('docs/data/nearshore.json').write_text(json.dumps(out,separators=(',',':'),ensure_ascii=False)+'\n')
