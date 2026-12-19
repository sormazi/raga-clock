/* ============================================================
   RAGA CLOCK — pulling back to see the whole city
   A small button by Saraswati, a scroll down over the scene on a
   desktop, or a pinch on a phone: the camera rises slowly from her
   lotus until all of Pataliputra lies along the river, and the page
   steps aside. The same gestures, the button or Escape bring it back.
   ============================================================ */
(function(){
  const btn = document.getElementById('cityBtn');
  const has3D = () => window.RC3D && window.RC3D.showCity;
  const inCity = () => has3D() && window.RC3D.cityView;
  const blocked = el => el && el.closest && el.closest('button, a, input, select, label, .panel, .sheet, .overlay, .chakra-wrap, .keys, .more-drawer, .dial-foot');

  function go(on){
    if (!has3D()) return;
    /* scroll to the top first and pull back only once the page is still: a
       page scrolling under a moving camera tears on a phone */
    if (on && window.scrollY > 4){
      window.scrollTo({ top: 0, behavior: 'smooth' });
      let done = false;
      const fire = () => { if (done) return; done = true; window.removeEventListener('scrollend', fire); window.RC3D.showCity(true); };
      window.addEventListener('scrollend', fire, { once: true });
      setTimeout(fire, 650);
    } else window.RC3D.showCity(on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'Return to Saraswati' : 'See the whole city');
  }
  btn.addEventListener('click', e => { e.stopPropagation(); go(!inCity()); });

  /* a desktop scroll over the scene */
  let wheelLock = 0;
  window.addEventListener('wheel', e => {
    if (!has3D() || blocked(e.target)) return;
    if (window.innerWidth < 1100 && !inCity()) return;      // on narrow screens the wheel scrolls the page
    const now = performance.now();
    if (now < wheelLock) return;
    if (e.deltaY > 12 && !inCity()){ go(true); wheelLock = now + 1500; }
    else if (e.deltaY < -12 && inCity()){ go(false); wheelLock = now + 1500; }
  }, { passive: true });

  /* a pinch on a phone: fingers together to pull back, apart to return */
  let pinch = null;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  document.addEventListener('touchstart', e => {
    if (e.touches.length === 2 && !blocked(e.target)) pinch = { d: dist(e.touches), done: false };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!pinch || pinch.done || e.touches.length !== 2) return;
    const k = dist(e.touches) / pinch.d;
    if (k < 0.78 && !inCity()){ go(true); pinch.done = true; }
    else if (k > 1.28 && inCity()){ go(false); pinch.done = true; }
  }, { passive: true });
  document.addEventListener('touchend', e => { if (e.touches.length < 2) pinch = null; }, { passive: true });

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && inCity()) go(false); });
})();
