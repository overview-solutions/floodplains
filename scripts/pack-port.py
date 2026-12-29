"""Build the regional NOAA relief and project the reviewed facility locators.
Run from repo root with Python (rasterio, pyproj, numpy) and Node.
"""
import gzip
import json
import subprocess
from pathlib import Path
from urllib.parse import urlencode

import numpy as np
import rasterio
from pyproj import Transformer

root = Path('docs/data')
raw = Path('scratch/regional/dem172.tif')
raw.parent.mkdir(exist_ok=True, parents=True)
# NOAA NCEI Puget Sound NAVD88, DEM 5165. Lock the raster to avoid
# mixing geodetic elevations with tide-referenced or global models.
params = {
    'bbox': '497500,5290800,529500,5334800', 'bboxSR': 26910, 'imageSR': 26910,
    'size': '1600,2200', 'format': 'tiff', 'pixelType': 'F32', 'compression': 'LZ77',
    'interpolation': 'RSP_BilinearInterpolation',
    'mosaicRule': '{"mosaicMethod":"esriMosaicLockRaster","lockRasterIds":[172]}',
    'f': 'image'
}
server = 'https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_all/ImageServer'
if not raw.exists():
    temp = raw.with_suffix('.part')
    subprocess.run(['curl', '-fsSL', server+'/exportImage?'+urlencode(params,safe=','), '-o', temp], check=True)
    temp.replace(raw)
with rasterio.open(raw) as ds:
    assert ds.crs.to_epsg() == 26910 and ds.shape == (2200, 1600)
    assert tuple(ds.bounds) == (497500, 5290800, 529500, 5334800)
    heights = ds.read(1)
    assert -210 < heights.min() < -180 and 1400 < heights.max() < 1600
    # Each row starts with an absolute decimeter height followed by signed deltas.
    values = np.rint(heights*10).astype('<i2')
    values[:, 1:] = np.diff(values, axis=1)
    (root/'port-terrain.bin').write_bytes(gzip.compress(values.tobytes(), mtime=0))

locators = json.loads(subprocess.check_output(['node', '-p',
    "JSON.stringify(require('./scripts/port-locators.cjs'))"]))
transform = Transformer.from_crs(4326,26910,always_xy=True)
for marker in locators.values():
    east,north = transform.transform(marker['lon'], marker['lat'])
    marker['xy'] = [round(east,1), round(north,1)]
(root/'port-locators.json').write_text(json.dumps(locators, ensure_ascii=False, indent=2)+'\n')
