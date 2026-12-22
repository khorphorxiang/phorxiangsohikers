// Trail page: tap the cover or a gallery photo to see it big. Swipe or use the arrows to move between photos.
(() => {
  const links = [...document.querySelectorAll('.trail-cover, .gallery a')];
  if (!links.length || !window.HTMLDialogElement) return;
  const d = document.createElement('dialog');
  d.className = 'lightbox';
  d.setAttribute('aria-label', 'Photo viewer');
  d.innerHTML = '<img alt=""><button class="lb-x" aria-label="Close">×</button><button class="lb-prev" aria-label="Previous photo">‹</button><button class="lb-next" aria-label="Next photo">›</button><p class="lb-n"></p>';
  document.body.append(d);
  const img = d.querySelector('img'), n = d.querySelector('.lb-n');
  const many = links.length > 1;
  d.querySelector('.lb-prev').hidden = d.querySelector('.lb-next').hidden = !many;
  let i = 0;
  const show = (k) => {
    i = (k + links.length) % links.length;
    img.src = links[i].href;
    img.alt = links[i].querySelector('img')?.alt || '';
    n.textContent = many ? `${i + 1} / ${links.length}` : '';
  };
  links.forEach((a, k) => a.addEventListener('click', (e) => { e.preventDefault(); show(k); d.showModal(); }));
  d.querySelector('.lb-x').onclick = () => d.close();
  d.querySelector('.lb-prev').onclick = () => show(i - 1);
  d.querySelector('.lb-next').onclick = () => show(i + 1);
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  let x0 = null;
  d.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  d.addEventListener('touchend', (e) => {
    if (x0 == null || !many) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(dx < 0 ? i + 1 : i - 1);
  });
})();
