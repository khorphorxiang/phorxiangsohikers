// 3D mountain map: real terrain, a satellite picture on top, my GPS route, and a fly-along button.
(() => {
  const $ = (id) => document.getElementById(id);
  const areas = (window.MAP3D && window.MAP3D.areas) || [];
  const msg = $('m3-msg'), read = $('m3-read'), play = $('m3-play'), chips = $('m3-chips');
  const back = document.querySelector('.m3-top a').getAttribute('href');
  const fail = () => { msg.hidden = false; msg.innerHTML = ''; const a = document.createElement('a'); a.href = back; a.textContent = 'go back to the trip'; msg.append('This phone or browser can\'t show the 3D map. Try Chrome or Safari, or ', a, '.'); };
  if (!window.maplibregl || !areas.length) return fail();

  const COLORS = ['#ff8a1f', '#35d0ff', '#ffe14a', '#ff7ac0', '#9dff6a', '#c9a4ff'];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EXAG = 1.25;
  const boundsOf = (pts) => pts.reduce((b, p) => b.extend([p[0], p[1]]), new maplibregl.LngLatBounds());
  const areaPts = (a) => a.routes.length ? a.routes.flatMap((r) => r.track) : a.points.map((p) => [p[2], p[1]]);
  const areaView = (a) => ({ bounds: boundsOf(areaPts(a)), bearing: a.bearing });

  // The free height data has a few false spikes. "caps" in map3d.json flattens them: [west, south, east, north, highest metres].
  const caps = areas.flatMap((a) => a.caps || []);
  if (caps.length) maplibregl.addProtocol('dem', async ({ url }, abort) => {
    const res = await fetch(url.replace('dem:', 'https:'), { signal: abort.signal });
    if (!res.ok) throw new Error(`Terrain ${res.status}`);
    const data = await res.arrayBuffer();
    const [z, x, y] = url.match(/(\d+)\/(\d+)\/(\d+)\.png/).slice(1).map(Number);
    const px = (lon) => ((lon + 180) / 360 * 2 ** z - x) * 256;
    const py = (lat) => ((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** z - y) * 256;
    const hits = caps.map(([w, s, e, n, top]) => [Math.max(0, Math.floor(px(w))), Math.max(0, Math.floor(py(n))), Math.min(256, Math.ceil(px(e))), Math.min(256, Math.ceil(py(s))), top]).filter(([l, t, r, b]) => r > l && b > t);
    if (!hits.length) return { data };
    const bmp = await createImageBitmap(new Blob([data], { type: 'image/png' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bmp, 0, 0);
    for (const [l, t, r, b, top] of hits) {
      const img = g.getImageData(l, t, r - l, b - t), d = img.data;
      for (let i = 0; i < d.length; i += 4) if (d[i] * 256 + d[i + 1] - 32768 > top) { d[i] = (top + 32768) >> 8; d[i + 1] = (top + 32768) & 255; d[i + 2] = 0; }
      g.putImageData(img, l, t);
    }
    return { data: await (await new Promise((ok) => c.toBlob(ok))).arrayBuffer() };
  });

  const sources = {
    // CC BY 4.0 layer (2016): the backdrop far from the mountain
    far: { type: 'raster', tileSize: 256, maxzoom: 13, tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
      attribution: '<a href="https://cloudless.eox.at">EOxCloudless</a> by EOX (modified Copernicus Sentinel data 2016, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)' },
    dem: { type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom: 13, tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'].map((u) => (caps.length ? u.replace('https:', 'dem:') : u)),
      attribution: 'Terrain: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen, USGS/SRTM and others</a> · Place data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' },
  };
  const layers = [{ id: 'bg', type: 'background', paint: { 'background-color': '#22402f' } }, { id: 'far', type: 'raster', source: 'far', paint: { 'raster-brightness-max': 0.92 } }];
  areas.forEach((a, i) => {
    if (a.image && a.bounds) {
      const [w, s, e, n] = a.bounds;
      sources[`sat${i}`] = { type: 'image', url: a.image, coordinates: [[w, n], [e, n], [e, s], [w, s]] };
      layers.push({ id: `sat${i}`, type: 'raster', source: `sat${i}`, paint: { 'raster-fade-duration': 0 } });
    }
  });
  // Last day at the bottom: where the way down repeats the way up, Day 1 stays visible.
  areas.forEach((a, i) => a.routes.map((r, j) => [r, j]).reverse().forEach(([r, j]) => {
    r.color = COLORS[j % COLORS.length];
    const id = `r${i}-${j}`;
    sources[id] = { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: r.track.map((p) => [p[0], p[1]]) } } };
    const layout = { 'line-cap': 'round', 'line-join': 'round' };
    layers.push({ id: `${id}-edge`, type: 'line', source: id, layout, paint: { 'line-color': '#1a0f06', 'line-width': 8, 'line-opacity': 0.55 } });
    layers.push({ id, type: 'line', source: id, layout, paint: { 'line-color': r.color, 'line-width': 4.5 } });
  }));

  let map;
  try {
    map = new maplibregl.Map({
      container: 'map3d', maxPitch: 80, minZoom: 8, maxZoom: 16.5, attributionControl: false, ...areaView(areas[0]), fitBoundsOptions: { padding: 70 },
      style: { version: 8, sources, layers, terrain: { source: 'dem', exaggeration: EXAG },
        sky: { 'sky-color': '#6fa8dc', 'horizon-color': '#dfeaf2', 'fog-color': '#cfdde4', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.5, 'fog-ground-blend': 0.75 } },
    });
  } catch { return fail(); }
  window.trailMap3d = map;
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: areas.some((a) => a.image) ? 'Mountain photo: contains modified Copernicus Sentinel data' : undefined }), 'bottom-right');

  for (const a of areas) for (const [name, lat, lon, kind] of a.points) {
    const el = document.createElement('div');
    el.className = `m3-pin ${kind || ''}`;
    const b = document.createElement('b');
    b.textContent = name;
    el.append(b);
    if (kind === 'peak') el.style.zIndex = 2;
    new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '0.25' }).setLngLat([lon, lat]).addTo(map);
  }

  // ----- views -----
  let spin = !calm, flying = null, current = { a: 0, r: -1 };
  function look(pts, bearing, ms) {
    const small = Math.min(innerWidth, innerHeight) < 500;
    const cam = map.cameraForBounds(boundsOf(pts), { bearing, padding: { top: small ? 90 : 110, bottom: small ? 130 : 150, left: small ? 60 : 90, right: small ? 60 : 90 } });
    map.easeTo({ center: cam.center, zoom: Math.min(cam.zoom, 14.6), bearing, pitch: 62, duration: calm ? 0 : ms });
  }
  function choose(a, r, ms = 1800) {
    stop();
    current = { a, r };
    const area = areas[a];
    look(r < 0 ? areaPts(area) : area.routes[r].track, area.bearing, ms);
    [...chips.children].forEach((c) => { const on = +c.dataset.a === a && +c.dataset.r === r; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    play.hidden = !area.routes.length;
    read.textContent = area.routes.length ? '' : 'Drag to spin. My route line is coming soon.';
    areas.forEach((x, i) => x.routes.forEach((_, j) => { const dim = i === a && r >= 0 && j !== r; map.setPaintProperty(`r${i}-${j}`, 'line-opacity', dim ? 0.3 : 1); map.setPaintProperty(`r${i}-${j}-edge`, 'line-opacity', dim ? 0.15 : 0.55); }));
  }
  function chip(label, a, r, color) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.a = a; b.dataset.r = r;
    if (color) { const i = document.createElement('i'); i.style.setProperty('--c', color); b.append(i); }
    b.append(label);
    b.onclick = () => { spin = false; choose(a, r); };
    chips.append(b);
  }
  areas.forEach((a, i) => {
    if (areas.length > 1 || a.routes.length > 1) chip(areas.length > 1 ? a.title : 'Whole route', i, -1);
    if (a.routes.length > 1) a.routes.forEach((r, j) => chip(r.label, i, j, r.color));
  });

  // ----- fly along the route -----
  const rad = Math.PI / 180;
  const metres = (p, q) => Math.hypot((q[0] - p[0]) * Math.cos(p[1] * rad), q[1] - p[1]) * 111195;
  const heading = (p, q) => Math.atan2((q[0] - p[0]) * Math.cos(p[1] * rad), q[1] - p[1]) / rad;
  const dot = document.createElement('div');
  dot.className = 'm3-me';
  const me = new maplibregl.Marker({ element: dot });
  function pathOf(area, r) {
    const out = [];
    (r < 0 ? area.routes : [area.routes[r]]).forEach((route) => {
      let day = 0;
      route.track.forEach((p, i) => {
        const prev = out[out.length - 1];
        const d = prev ? metres(prev.p, p) : 0;
        if (i) day += d;
        out.push({ p, at: (prev ? prev.at : 0) + d, day, label: route.label });
      });
    });
    return out;
  }
  function pointAt(path, m, from = 0) {
    let i = from;
    while (i < path.length - 2 && path[i + 1].at < m) i++;
    const a = path[i], b = path[i + 1], t = b.at > a.at ? Math.max(0, Math.min(1, (m - a.at) / (b.at - a.at))) : 0;
    const mix = (x, y) => x + (y - x) * t;
    return { i, label: a.label, day: b.label === a.label ? mix(a.day, b.day) : a.day, p: [mix(a.p[0], b.p[0]), mix(a.p[1], b.p[1])], ele: a.p[2] == null || b.p[2] == null ? null : mix(a.p[2], b.p[2]) };
  }
  function stop() {
    if (!flying) return;
    cancelAnimationFrame(flying.raf);
    flying = null;
    play.textContent = '▶ Fly the route';
    me.remove();
  }
  function fly() {
    spin = false;
    const area = areas[current.a], path = pathOf(area, current.r), total = path[path.length - 1].at;
    const secs = Math.max(20, Math.min(90, (total / 1000) * 3.5));
    const start = path[0].p;
    let bearing = heading(start, pointAt(path, Math.min(700, total)).p);
    const f = flying = { raf: 0 };
    play.textContent = '■ Stop';
    me.setLngLat([start[0], start[1]]).addTo(map);
    let m = 0, last = 0, idx = 0;
    const frame = (now) => {
      if (flying !== f) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      m = Math.min(total, m + (total / secs) * dt);
      const here = pointAt(path, m, idx), ahead = pointAt(path, Math.min(total, m + 700), here.i);
      idx = here.i;
      if (metres(here.p, ahead.p) > 60) {
        const turn = ((heading(here.p, ahead.p) - bearing + 540) % 360) - 180;
        bearing += turn * Math.min(1, dt * 0.8);
      }
      me.setLngLat(here.p);
      map.jumpTo({ center: here.p, bearing, pitch: 64, zoom: 14.1 });
      read.textContent = `${here.label} · ${(here.day / 1000).toFixed(1)} km${here.ele == null ? '' : ` · ${Math.round(here.ele).toLocaleString('en-US')} m`}`;
      if (m >= total) { choose(current.a, current.r, 2500); return; }
      f.raf = requestAnimationFrame(frame);
    };
    map.flyTo({ center: start, bearing, pitch: 64, zoom: 14.1, duration: calm ? 0 : 2200 });
    map.once('moveend', () => { if (flying === f) f.raf = requestAnimationFrame(frame); });
  }
  play.onclick = () => (flying ? choose(current.a, current.r, 1200) : fly());

  // ----- slow turn until the visitor touches the map -----
  const halt = () => { spin = false; if (flying) { stop(); read.textContent = ''; } };
  map.getCanvas().addEventListener('pointerdown', halt);
  map.getCanvas().addEventListener('wheel', halt, { passive: true });
  function turn() {
    if (!spin) return;
    if (!map.isEasing()) map.setBearing(map.getBearing() + 0.05);
    requestAnimationFrame(turn);
  }

  const wanted = decodeURIComponent(location.hash.slice(1));
  // Buttons work at once; the message goes when the mountain is drawn, or after a while on a slow connection.
  const shown = () => { msg.hidden = true; };
  map.once('load', shown);
  setTimeout(shown, 9000);
  map.once('style.load', () => {
    const credits = document.querySelector('.maplibregl-ctrl-attrib');
    const fold = () => { credits?.classList.remove('maplibregl-compact-show'); credits?.removeAttribute('open'); }; // behind the (i) button
    fold();
    map.once('load', fold);
    let a = 0, r = -1;
    areas.forEach((x, i) => x.routes.forEach((y, j) => { if (y.slug === wanted) { a = i; r = x.routes.length > 1 ? j : -1; } }));
    choose(a, r, 2500);
    if (r >= 0) spin = false;
    turn();
  });
})();
