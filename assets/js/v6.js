/* Ouf v6 : scènes au défilement, cartes qui s'empilent, pile d'aliments, barre « Obtenir ». */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const back = t => { const c = 1.3; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const prog = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
  const visible = el => { const r = el.getBoundingClientRect(); return r.bottom > -60 && r.top < innerHeight + 60; };
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const setv = (el, k, v) => el.style.setProperty(k, v.toFixed(4));

  const taches = [];
  let tic = false;
  const frame = () => { tic = false; taches.forEach(f => f()); };
  const relance = () => { if (!tic) { tic = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', relance, { passive: true });
  addEventListener('resize', relance);

  /* Les scènes montent doucement à l'écran, au rythme du doigt */
  const vues = $$('.sc5-v img');
  if (vues.length && !calme) {
    taches.push(() => {
      const h = innerHeight;
      vues.forEach(im => {
        const r = im.parentNode.getBoundingClientRect();
        if (r.bottom < -80 || r.top > h + 80) return;
        setv(im, '--e', ease(clamp((h - r.top) / (h * .62))));
      });
    });
  }

  /* Filet de sécurité : si l'animation d'entrée ne démarre pas, le premier écran s'affiche quand même */
  setTimeout(() => document.documentElement.classList.add('pret'), 1900);

  /* Premier écran : le produit grandit un peu quand on descend */
  const hv = $('.a-hero-v');
  if (hv && !calme) taches.push(() => { if (scrollY < innerHeight * 1.3) setv(hv, '--z', clamp(scrollY / innerHeight)); });

  /* La phrase qui s'allume mot à mot */
  if (!calme) $$('[data-say]').forEach(say => {
    const mots = [];
    const coupe = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/( +)/).forEach(t => {
          if (!t) return;
          if (t.trim() === '') { f.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span');
          s.className = 'w'; s.textContent = t; f.appendChild(s); mots.push(s);
        });
        n.replaceChild(f, c);
      } else if (c.nodeType === 1) coupe(c);
    });
    coupe(say);
    taches.push(() => {
      const r = say.getBoundingClientRect(), h = innerHeight;
      if (r.bottom < -40 || r.top > h + 40) return;
      const p = clamp((h * .86 - r.top) / (r.height + h * .42));
      mots.forEach((m, i) => setv(m, '--o', clamp(p * (mots.length + 3) - i)));
    });
  });

  /* Les grandes cartes s'empilent les unes sur les autres */
  const tas = $('.a-stack');
  if (tas && !calme && CSS.supports('position', 'sticky')) {
    const cartes = $$('.a-card', tas);
    const cale = () => {
      const haut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 64;
      cartes.forEach((c, i) => c.style.setProperty('--st', Math.round(Math.min(haut + 10 + i * 10, innerHeight - c.offsetHeight - 14)) + 'px'));
    };
    tas.classList.add('js');
    cale();
    addEventListener('resize', cale);
    addEventListener('load', cale);
    $$('img', tas).forEach(im => im.addEventListener('load', cale));
    taches.push(() => {
      cartes.forEach((c, i) => {
        const n = cartes[i + 1];
        if (!n) return;
        const a = c.getBoundingClientRect(), b = n.getBoundingClientRect();
        if (a.bottom < -80 || a.top > innerHeight + 80) return;
        setv(c, '--k', clamp(1 - (b.top - a.top) / a.height));
      });
    });
  }

  /* Le crible : l'aliment du milieu est scanné, puis le suivant arrive */
  const cr = $('[data-crible]');
  if (cr) {
    const piste = $('[data-scan-t]', cr), ims = $$('img', piste), res = $('[data-scan-res]', cr), coins = $('.scan-c', cr);
    const PRE = 5, N = ims.length - PRE - 6;
    let i = 0, vu = false;
    const pose = k => ims.forEach((im, n) => im.classList.toggle('ici', n === k + PRE || n === k + PRE - N || n === k + PRE + N));
    const ecrit = k => {
      const d = ims[(k % N) + PRE].dataset;
      res.firstElementChild.textContent = d.n;
      $('[data-kc]', res).textContent = d.k + ' kcal';
      $('.dot', res).className = 'dot ' + d.b;
      $('[data-lv]', res).textContent = 'Gonflement ' + d.l;
    };
    const pas = () => {
      i += 1;
      piste.style.setProperty('--i', i);
      pose(i);
      res.classList.add('chg');
      setTimeout(() => {
        ecrit(i);
        res.classList.remove('chg');
        coins.classList.add('bip'); void coins.offsetWidth; coins.classList.remove('bip');
      }, 560);
      if (i === N) setTimeout(() => {
        piste.classList.add('saute');
        i = 0; piste.style.setProperty('--i', 0); pose(0);
        void piste.offsetWidth;
        piste.classList.remove('saute');
      }, 1100);
    };
    /* les images hors champ sur les côtés se chargent dès que la section approche */
    const charge = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      $$('img', cr).forEach(im => { im.loading = 'eager'; });
      charge.disconnect();
    }, { rootMargin: '1200px 0px' });
    charge.observe(cr);
    if (!calme) {
      new IntersectionObserver(es => { vu = es[0].isIntersecting; }, { threshold: .3 }).observe(cr);
      setInterval(() => { if (vu && !document.hidden) pas(); }, 2400);
    }
  }


  /* Scènes vivantes : chaque scène se joue quand elle arrive à l'écran, une fois ses images prêtes */
  const svs = $$('[data-sv]');
  if (svs.length && !calme && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('sv-js');
    const pretes = s => Promise.all($$('img', s).map(im => { im.loading = 'eager'; return im.complete && im.naturalWidth ? 1 : im.decode().catch(() => 1); }));
    const proche = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      $$('img', e.target).forEach(im => { im.loading = 'eager'; });
      proche.unobserve(e.target);
    }), { rootMargin: '900px 0px' });
    const joue = new IntersectionObserver(es => es.forEach(e => {
      const s = e.target;
      if (!e.isIntersecting) { s.classList.remove('on'); s.dataset.vu = ''; return; }
      if (e.intersectionRatio < .3 || s.dataset.vu) return;
      s.dataset.vu = '1';
      pretes(s).then(() => { if (s.dataset.vu) s.classList.add('on'); });
    }), { threshold: [0, .3] });
    svs.forEach(s => { proche.observe(s); joue.observe(s); });
  }

  /* Les lettres « ouf » : elles tombent la première fois qu'on les voit en entier, puis bougent ; elles s'écrasent sous le doigt */
  $$('.fin7-ouf, .a-h1 .oufl').forEach(g => {
    if (calme || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('sv-js');
    const ims = $$('img', g);
    const charge = () => ims.forEach(im => { im.loading = 'eager'; });
    if (document.readyState === 'complete') charge(); else addEventListener('load', charge);
    let vu = false;
    new IntersectionObserver(es => es.forEach(e => {
      if (e.intersectionRatio >= .8) {
        if (vu) return;
        vu = true; charge();
        Promise.all(ims.map(im => im.complete && im.naturalWidth ? 1 : im.decode().catch(() => 1))).then(() => { if (vu) g.classList.add('joue'); });
      } else if (!e.isIntersecting) { vu = false; g.classList.remove('joue'); }
    }), { threshold: [0, .8], rootMargin: '0px 0px -8% 0px' }).observe(g);
    ims.forEach(im => {
      const pouf = () => { im.classList.add('pouf'); setTimeout(() => im.classList.remove('pouf'), 130); };
      im.addEventListener('pointerdown', pouf);
    });
  });

  /* Les questions : la réponse se déplie en douceur (hauteur), le texte monte, le + devient un − */
  $$('.faq').forEach(faq => {
    if (calme || !Element.prototype.animate) return;
    faq.classList.add('acc');
    $$('details', faq).forEach(d => {
      const sum = d.querySelector('summary');
      if (!sum) return;
      const w = document.createElement('div');
      w.className = 'faq-w';
      [...d.children].forEach(c => { if (c !== sum) w.appendChild(c); });
      d.appendChild(w);
      if (d.open) d.classList.add('ouv');
      let an = null;
      const va = (de, vers, ms, courbe, fin) => {
        an = w.animate([{ height: de + 'px' }, { height: vers + 'px' }], { duration: ms, easing: courbe });
        an.onfinish = () => { an = null; if (fin) fin(); };
      };
      sum.addEventListener('click', e => {
        e.preventDefault();
        const de = d.open ? w.getBoundingClientRect().height : 0;
        if (an) { an.cancel(); an = null; }
        if (!d.classList.contains('ouv')) {
          d.open = true;
          d.classList.add('ouv');
          va(de, w.offsetHeight, 560, 'cubic-bezier(.22,1,.3,1)');
        } else {
          d.classList.remove('ouv');
          va(de, 0, 400, 'cubic-bezier(.45,0,.2,1)', () => { d.open = false; });
        }
      });
      d.addEventListener('toggle', () => { if (!an) d.classList.toggle('ouv', d.open); });
    });
  });

  frame();
})();
