#!/usr/bin/env python3
"""Make the satellite pictures used by the 3D maps (public/images/3d/*.webp).

Each picture is one clear Sentinel-2 photo, free to use with the credit
"Contains modified Copernicus Sentinel data". Needs Pillow.
Run:  python3 tools/satellite.py [name ...]      (no name = all of them)
"""
import io, json, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFilter

# name: (west, south, east, north, Sentinel-2 day + tile, brightness)
AREAS = {
    'kinabalu':  (116.460, 5.975, 116.650, 6.165, ('20200808', 'T50NMM'), 1.25),
    'rinjani':   (116.330, -8.500, 116.570, -8.270, ('20260531', 'T50LMR'), 1.25),
    'fuji':      (138.620, 35.260, 138.850, 35.450, ('20251107', 'T54STE'), 1.35),
    'shirouma':  (137.650, 36.660, 137.900, 36.860, ('20221002', 'T54STF'), 1.25),
    'bromo':     (112.850, -8.040, 113.050, -7.840, ('20240812', 'T49MGM'), 1.2),
    'ijen':      (114.150, -8.150, 114.340, -7.970, ('20210724', 'T49MHM'), 1.25),
    'mulu':      (114.770, 3.970, 114.990, 4.190, ('20200513', 'T50NKK'), 1.5),
    'annapurna': (83.700, 28.300, 83.990, 28.640, ('20261026', 'T44RQS'), 1.15),
}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'images', '3d')
API = 'https://planetarycomputer.microsoft.com/api'
LONG = 2048


def item_id(day, tile, box):
    iso = f'{day[:4]}-{day[4:6]}-{day[6:]}'
    body = {'collections': ['sentinel-2-l2a'], 'bbox': box, 'datetime': f'{iso}T00:00:00Z/{iso}T23:59:59Z', 'limit': 20}
    req = urllib.request.Request(f'{API}/stac/v1/search', json.dumps(body).encode(), {'Content-Type': 'application/json'})
    ids = [f['id'] for f in json.load(urllib.request.urlopen(req, timeout=60))['features'] if f'_{tile}_' in f['id']]
    if not ids:
        raise SystemExit(f'No Sentinel-2 photo {tile} on {day}')
    return ids[0]


def make(name):
    w, s, e, n, (day, tile), bright = AREAS[name]
    my = lambda lat: math.degrees(math.asinh(math.tan(math.radians(lat))))
    ratio = (e - w) / (my(n) - my(s))
    size = (LONG, round(LONG / ratio)) if ratio >= 1 else (round(LONG * ratio), LONG)
    url = (f'{API}/data/v1/item/bbox/{w},{s},{e},{n}/{size[0]}x{size[1]}.png?collection=sentinel-2-l2a'
           f'&item={item_id(day, tile, [w, s, e, n])}&assets=visual&dst_crs=epsg:3857&resampling=bilinear')
    im = Image.open(io.BytesIO(urllib.request.urlopen(url, timeout=120).read())).convert('RGB')
    # Lift the dark forest without burning out snow and rock.
    lut = [round(255 * min(1, (v / 255) ** (1 / bright))) for v in range(256)]
    im = im.point(lut * 3)
    # Soft edge, so the picture melts into the lower-detail background around it.
    pad = LONG // 14
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rectangle((pad, pad, im.width - pad, im.height - pad), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(pad / 2.6))
    im.putalpha(mask)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f'{name}.webp')
    im.save(path, 'WEBP', quality=76, method=5)
    return f'{name}: {im.size} {os.path.getsize(path) // 1024} KB'


if __name__ == '__main__':
    with ThreadPoolExecutor(4) as pool:
        for line in pool.map(make, sys.argv[1:] or AREAS):
            print(line)
