// Dra. Beatriz Manfredini — prévia. Vanilla, sem dependências.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* topo sólido após rolar */
  const top = $('[data-top]');
  const onScrollTop = () => top.classList.toggle('is-solid', scrollY > 24);
  addEventListener('scroll', onScrollTop, { passive: true }); onScrollTop();

  /* entrada: títulos em máscara e blocos */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0, rootMargin: '0px 0px -8% 0px' });
  $$('.mask, [data-reveal]').forEach(el => io.observe(el));

  const cover = $('.cover');
  let scheduled = false;
  function updateCover() {
    scheduled = false;
    const progress = clamp(-cover.getBoundingClientRect().top / cover.offsetHeight);
    cover.style.setProperty('--travel', reduce.matches ? 0 : progress.toFixed(4));
  }
  function scheduleCover() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateCover);
    }
  }
  addEventListener('scroll', scheduleCover, {passive:true});
  addEventListener('resize', scheduleCover);
  reduce.addEventListener('change', scheduleCover);
  updateCover();

  /* ANTES / DEPOIS */
  const ba = $('[data-ba]');
  if (ba) {
    const frame = $('.ba__frame', ba), range = $('.ba__range', ba);
    let cur = 50, tgt = 50, raf = 0, touched = false;
    const paint = () => { frame.style.setProperty('--x', cur.toFixed(2) + '%'); };
    const loop = () => {
      cur += (tgt - cur) * .16;
      if (Math.abs(tgt - cur) < .05) cur = tgt;
      paint(); raf = cur === tgt ? 0 : requestAnimationFrame(loop);
    };
    const set = v => { tgt = clamp(v, 0, 100); if (!raf) raf = requestAnimationFrame(loop); };
    range.addEventListener('input', () => { touched = true; set(+range.value); });
    ['pointerdown'].forEach(ev => range.addEventListener(ev, () => { touched = true; ba.classList.add('is-drag'); }));
    ['pointerup', 'pointercancel', 'blur'].forEach(ev => range.addEventListener(ev, () => ba.classList.remove('is-drag')));
    paint();


  }

  /* CONTATO: cidade escolhida muda o texto e a mensagem */
  const wa = $('[data-wa-city]');
  const label = $('[data-city-label]');
  $$('.city').forEach(b => b.addEventListener('click', () => {
    $$('.city').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
    const c = b.dataset.city;
    label.textContent = c;
    wa.href = 'https://wa.me/5548998266000?text=' + encodeURIComponent(`Olá, Dra. Beatriz! Gostaria de agendar uma avaliação em ${c}.`);
  }));

  /* CTA fixo (celular) some sobre o contato */
  const sticky = $('[data-sticky]'), contact = $('[data-contact]');
  if (sticky && contact) {
    const visible = new Set();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
      sticky.hidden = visible.size > 0;
    });
    observer.observe(cover);
    observer.observe(contact);
  }
})();
