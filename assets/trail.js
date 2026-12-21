// Trail page: map of the GPX line, and a touchable elevation chart linked to the map.
(() => {
  const data = window.TRAIL;
  const el = document.getElementById('map');
  if (!data || !el || !window.L) return;
  const map = L.map(el, { scrollWheelZoom: false, tap: true });
  const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 17, attribution: 'Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Style © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
  });
  const street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });
  topo.addTo(map);
  L.control.layers({ Topo: topo, Street: street }, null, { position: 'topright' }).addTo(map);
  const bounds = L.latLngBounds(data.track);
  map.fitBounds(bounds, { padding: [24, 24] });
  L.polyline(data.track, { color: '#fff', weight: 9, opacity: 0.6 }).addTo(map);
  L.polyline(data.track, { color: '#e2701a', weight: 5, opacity: 0.95 }).addTo(map);
  const start = data.track[0], end = data.track[data.track.length - 1];
  L.circleMarker(start, { radius: 8, color: '#fff', weight: 3, fillColor: '#1f8a4c', fillOpacity: 1 }).addTo(map).bindTooltip('Start');
  if (Math.abs(start[0] - end[0]) + Math.abs(start[1] - end[1]) > 0.0005)
    L.circleMarker(end, { radius: 8, color: '#fff', weight: 3, fillColor: '#c0392b', fillOpacity: 1 }).addTo(map).bindTooltip('Finish');
  const dot = L.circleMarker(start, { radius: 7, color: '#14382a', weight: 3, fillColor: '#ffd2a6', fillOpacity: 1 });

  const svg = document.querySelector('svg.elev');
  const read = document.getElementById('elev-read');
  const prof = data.profile || [];
  if (!svg || prof.length < 2) return;
  const W = +svg.dataset.w, pl = +svg.dataset.pl, pr = +svg.dataset.pr;
  const maxKm = prof[prof.length - 1][0] || 1;
  const cursor = svg.querySelector('.cursor');
  function show(evt) {
    const r = svg.getBoundingClientRect();
    const x = ((evt.clientX - r.left) / r.width) * W;
    const km = Math.max(0, Math.min(maxKm, ((x - pl) / (W - pl - pr)) * maxKm));
    let best = prof[0];
    for (const p of prof) if (Math.abs(p[0] - km) < Math.abs(best[0] - km)) best = p;
    const cx = pl + (best[0] / maxKm) * (W - pl - pr);
    cursor.setAttribute('x1', cx); cursor.setAttribute('x2', cx); cursor.setAttribute('visibility', 'visible');
    read.textContent = `${best[0].toFixed(2)} km · ${best[1]} m above sea level`;
    dot.setLatLng([best[2], best[3]]).addTo(map);
  }
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerdown', show);
})();
