// Trail list: difficulty chips, region, search, sort, "GPX ready only". State is kept in the URL (?level=…&q=…).
(() => {
  const grid = document.getElementById('grid');
  if (!grid) return;
  const cards = [...grid.querySelectorAll('.card')];
  const chips = [...document.querySelectorAll('.chip')];
  const q = document.getElementById('q');
  const region = document.getElementById('region');
  const sort = document.getElementById('sort');
  const only = document.getElementById('onlygpx');
  const count = document.getElementById('count');
  const empty = document.getElementById('empty');
  let level = '';

  const params = new URLSearchParams(location.search);
  level = params.get('level') || '';
  q.value = params.get('q') || '';
  region.value = params.get('region') || '';
  sort.value = params.get('sort') || 'name';
  only.checked = params.get('gpx') === '1';

  const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

  function apply() {
    chips.forEach((c) => c.classList.toggle('on', c.dataset.level === level));
    const words = norm(q.value.trim()).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const c of cards) {
      const ok = (!level || c.dataset.level === level) && (!region.value || c.dataset.region === region.value)
        && (!only.checked || c.dataset.gpx === '1') && words.every((w) => c.dataset.search.includes(w));
      c.hidden = !ok;
      if (ok) shown++;
    }
    const by = {
      name: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
      new: (a, b) => (b.dataset.date || '').localeCompare(a.dataset.date || ''),
      short: (a, b) => (+a.dataset.km || 1e9) - (+b.dataset.km || 1e9),
      long: (a, b) => (+b.dataset.km || -1) - (+a.dataset.km || -1),
    }[sort.value] || (() => 0);
    [...cards].sort(by).forEach((c) => grid.appendChild(c));
    count.textContent = `Showing ${shown} of ${cards.length} trails`;
    empty.hidden = shown > 0;
    const p = new URLSearchParams();
    if (level) p.set('level', level);
    if (q.value.trim()) p.set('q', q.value.trim());
    if (region.value) p.set('region', region.value);
    if (sort.value !== 'name') p.set('sort', sort.value);
    if (only.checked) p.set('gpx', '1');
    history.replaceState(null, '', (p.toString() ? `?${p}` : location.pathname) + location.hash);
  }

  chips.forEach((c) => c.addEventListener('click', () => { level = c.dataset.level; apply(); }));
  q.addEventListener('input', apply);
  [region, sort, only].forEach((el) => el.addEventListener('change', apply));
  apply();
})();
