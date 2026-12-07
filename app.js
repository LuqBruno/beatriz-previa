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

  /* parallax suave do retrato (só ponteiro fino) */
  const art = $('[data-parallax]');
  if (art && fine.matches && !reduce.matches) {
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const loop = () => {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      art.style.setProperty('--px', cx.toFixed(3)); art.style.setProperty('--py', cy.toFixed(3));
      raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > .002) ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    addEventListener('pointermove', e => {
      tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; kick();
    }, { passive: true });
  }

  /* MÉTODO: rosto desenhado pela rolagem + etapas */
  const scene = $('[data-scene]');
  if (scene) {
    const steps = $$('.step', scene);
    const face = $('.face', scene);
    const parts = [
      [$('.face__hair', face), 0.00, 0.26],
      [$('.face__line', face), 0.02, 0.52],
      [$('.face__ear', face), 0.04, 0.24],
      [$('.face__guides', face), 0.08, 0.42],
      [$('.face__eye', face), 0.27, 0.48],
      [$('.face__plan', face), 0.50, 0.76],
      [$('.face__care', face), 0.76, 0.98],
    ];
    const labels = $('.face__labels', face);
    let cur = 0, target = 0, raf = 0, active = -1;
    const setActive = i => {
      if (i === active) return; active = i;
      steps.forEach((s, k) => {
        const on = k === i; s.classList.toggle('is-on', on);
        $('.step__b', s).setAttribute('aria-expanded', String(on));
      });
    };
    const paint = p => {
      parts.forEach(([el, a, b]) => el.style.setProperty('--e', ease(seg(p, a, b)).toFixed(4)));
      labels.style.setProperty('--el', ease(seg(p, .1, .4)).toFixed(3));
      setActive(Math.min(3, Math.floor(p * 4 + 1e-6)));
    };
    const measure = () => {
      const r = scene.getBoundingClientRect();
      const span = r.height - innerHeight;
      target = span > 0 ? clamp(-r.top / span) : 1;
    };
    const frame = () => {
      cur += (target - cur) * .12;
      if (Math.abs(target - cur) < .0007) cur = target;
      paint(cur);
      raf = cur === target ? 0 : requestAnimationFrame(frame);
    };
    const kick = () => { measure(); if (!raf) raf = requestAnimationFrame(frame); };

    const staticMode = () => reduce.matches || innerHeight < 560;
    const applyMode = () => {
      document.documentElement.classList.toggle('no-pin', staticMode());
      if (staticMode()) { cur = target = 1; paint(1); steps.forEach(s => s.classList.add('is-on')); active = -2; }
      else { active = -1; kick(); }
    };
    addEventListener('scroll', () => { if (!staticMode()) kick(); }, { passive: true });
    addEventListener('resize', applyMode);
    reduce.addEventListener?.('change', applyMode);
    applyMode();

    // clicar/focar numa etapa leva a rolagem até ela
    const goTo = i => {
      if (staticMode()) return;
      const span = scene.offsetHeight - innerHeight;
      const y = scene.getBoundingClientRect().top + scrollY + span * ((i + .5) / 4);
      scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
    };
    steps.forEach((s, i) => $('.step__b', s).addEventListener('click', () => goTo(i)));
  }

  /* CUIDADOS: painéis que se abrem */
  const panels = $$('.panel');
  const open = p => panels.forEach(x => {
    const on = x === p; x.classList.toggle('is-open', on);
    $('.panel__b', x).setAttribute('aria-expanded', String(on));
  });
  panels.forEach(p => {
    $('.panel__b', p).addEventListener('click', () => open(p));
    p.addEventListener('mouseenter', () => { if (fine.matches && innerWidth >= 900) open(p); });
    p.addEventListener('focusin', () => open(p));
  });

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

    // gesto de convite: a linha atravessa uma vez quando a imagem entra
    if (!reduce.matches) {
      const seen = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return; seen.disconnect();
        const t0 = performance.now(), dur = 2600;
        const run = t => {
          if (touched) return;
          const k = clamp((t - t0) / dur);
          const v = 50 + Math.sin(k * Math.PI * 2) * 34 * (1 - k * .15);
          cur = tgt = v; range.value = v; paint();
          if (k < 1) requestAnimationFrame(run); else { cur = tgt = 50; range.value = 50; paint(); }
        };
        setTimeout(() => requestAnimationFrame(run), 500);
      }, { threshold: .55 });
      seen.observe(ba);
    }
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
    new IntersectionObserver(es => { if (!reduce.matches) sticky.classList.toggle('is-hidden', es[0].isIntersecting); }, { threshold: .15 }).observe(contact);
  }
})();
