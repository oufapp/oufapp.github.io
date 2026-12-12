/* Ouf — site v3 */
(() => {
  const d = document, de = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const large = matchMedia('(min-width: 980px)');
  const fr = (n, dec = 0) => n.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const sans = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ');

  /* Arrivée */
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => de.classList.add('go')));
  (d.fonts && d.fonts.ready ? Promise.race([d.fonts.ready, new Promise(r => setTimeout(r, 700))]) : Promise.resolve()).then(go);

  /* Barre du haut et menu */
  const top = $('#top'), burger = $('.burger');
  const menu = ouvre => {
    de.classList.toggle('menu-open', ouvre);
    if (burger) { burger.setAttribute('aria-expanded', ouvre); burger.setAttribute('aria-label', ouvre ? 'Fermer le menu' : 'Ouvrir le menu'); }
  };
  if (burger) burger.addEventListener('click', () => menu(!de.classList.contains('menu-open')));
  $$('.menu a').forEach(a => a.addEventListener('click', () => menu(false)));
  d.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  large.addEventListener('change', () => menu(false));

  /* Apparitions */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('[data-r]').forEach(el => io.observe(el));

  /* Héros : profondeur au défilement */
  const couches = $$('.hero .stage-in');

  /* Fonctionnalités : défilent seules, on peut choisir */
  const feat = $('.feat');
  if (feat) {
    const tabs = $$('.feat-it', feat), ims = $$('.feat-view .scr img', feat);
    let cur = 0;
    const montre = (i, focus) => {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', 'false'); t.tabIndex = k === cur ? 0 : -1; });
      void feat.offsetWidth;
      tabs[cur].setAttribute('aria-selected', 'true');
      ims.forEach((im, k) => im.classList.toggle('on', k === cur));
      if (focus) tabs[cur].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => montre(i));
      t.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); montre(cur + 1, true); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); montre(cur - 1, true); }
      });
      $('.bar i', t).addEventListener('animationend', () => { if (+t.dataset.i === cur) montre(cur + 1); });
    });
    let vu = false, survol = false;
    const etat = () => feat.classList.toggle('pause', !vu || survol || calme);
    new IntersectionObserver(([e]) => { vu = e.isIntersecting; etat(); }, { threshold: 0.35 }).observe(feat);
    feat.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { survol = true; etat(); } });
    feat.addEventListener('pointerleave', () => { survol = false; etat(); });
    etat();
  }

  /* Le ventre : la loutre se dégonfle quand on descend, ou au doigt */
  const NIV = ['Ventre plat', 'Léger', 'Un peu gonflé', 'Gonflé', 'Très gonflé'];
  const COUL = ['#5E8F5B', '#6F8F4E', '#C9892B', '#C27A35', '#B9653F'];
  const range = $('[data-range]'), otter = $('.otter'), niveau = $('[data-niveau]');
  let main = false;
  const ventre = v => {
    if (!otter) return;
    const k = Math.round(v);
    $$('img', otter).forEach((im, i) => im.classList.toggle('on', i === k));
    if (niveau.textContent !== NIV[k]) { niveau.textContent = NIV[k]; niveau.style.color = COUL[k]; }
  };
  if (range) {
    const prend = () => { main = true; };
    range.addEventListener('pointerdown', prend);
    range.addEventListener('keydown', prend);
    range.addEventListener('input', () => ventre(+range.value));
    ventre(4);
  }
  const secVentre = $('#ventre');

  /* Boucle de défilement */
  let tic = false;
  const frame = () => {
    tic = false;
    const y = scrollY;
    if (top) top.classList.toggle('scrolled', y > 8);
    if (!calme && large.matches && y < innerHeight * 1.2) couches.forEach(c => { c.style.transform = `translate3d(0,${(y * +c.dataset.depth * -1).toFixed(1)}px,0)`; });
    if (range && !main && secVentre) {
      const r = otter.getBoundingClientRect(), mid = r.top + r.height / 2;
      if (r.top < innerHeight && r.bottom > 0) {
        const p = Math.min(1, Math.max(0, (innerHeight * 0.88 - mid) / (innerHeight * 0.5)));
        const v = 4 * (1 - p);
        range.value = v; ventre(v);
      }
    }
  };
  const onScroll = () => { if (!tic) { tic = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();

  /* Aliments */
  const blocs = $$('[data-foods]');
  if (blocs.length) {
    const PICKS = ['croissant', 'pates', 'avocat', 'soda', 'poulet', 'chips', 'yaourt', 'lentilles'];
    let data = null;
    const ORDRE = ['Féculents', 'Protéines', 'Légumes', 'Fruits', 'Laitages', 'Boissons', 'Plaisirs', 'Sauces et ajouts'];
    const rang = r => { const i = ORDRE.indexOf(r); return i < 0 ? 99 : i; };
    const charge = () => data || (data = fetch('assets/data/aliments.json').then(r => r.json()).then(j => ({ rayons: [...j.rayons].sort((a, b) => rang(a) - rang(b)), aliments: j.aliments.map((a, i) => [a, i]).sort((x, y) => rang(x[0].rayon) - rang(y[0].rayon) || x[1] - y[1]).map(x => x[0]) })));
    const carte = a => {
      const cent = a.poids ? Math.round(a.kcal * 100 / a.poids) : null;
      const unite = a.ml ? 'mL' : 'g';
      const why = a.why && a.why.length ? `<br>${a.why.join('. ')}.` : '';
      return `<button class="food" type="button" aria-expanded="false"><span class="im"><img src="assets/aliment/${a.img}.webp" width="320" height="320" alt="" loading="lazy" decoding="async"></span><span class="nm">${a.nom}</span><span class="po">${a.portion}${a.poids ? ` · ${a.poids} ${unite}` : ''}</span><span class="row"><span class="kcal">${a.kcal} <small>kcal</small></span><span class="gonf" data-b="${a.bloat}">${a.bloat}</span></span><span class="more"><b>${fr(a.p, a.p % 1 ? 1 : 0)} g</b> protéines · <b>${fr(a.g, a.g % 1 ? 1 : 0)} g</b> glucides · <b>${fr(a.l, a.l % 1 ? 1 : 0)} g</b> lipides${cent !== null ? `<br>Pour 100 ${unite} : <b>${cent} kcal</b>` : ''}${why}</span></button>`;
    };
    blocs.forEach(b => {
      const grid = $('[data-grid]', b), q = $('[data-q]', b), chips = $('[data-chips]', b), count = $('[data-count]', b);
      const accueil = b.dataset.foods === 'accueil';
      let rayon = '';
      const rend = async () => {
        const { rayons, aliments } = await charge();
        if (chips && !chips.children.length) {
          chips.innerHTML = ['Tous', ...rayons].map((r, i) => `<button class="chip" type="button" aria-pressed="${i === 0}" data-ray="${i ? r : ''}">${r}</button>`).join('');
          $$('.chip', chips).forEach(c => c.addEventListener('click', () => { rayon = c.dataset.ray; $$('.chip', chips).forEach(x => x.setAttribute('aria-pressed', x === c)); rend(); }));
        }
        const t = sans(q.value.trim());
        let l = aliments.filter(a => (!rayon || a.rayon === rayon) && (!t || sans(a.nom + ' ' + a.rayon + ' ' + (a.id || '')).includes(t)));
        if (accueil) l = t ? l.slice(0, 8) : PICKS.map(id => aliments.find(a => a.id === id)).filter(Boolean);
        grid.innerHTML = l.length ? l.map(carte).join('') : `<p class="vide">Pas encore dans la table. Dans l’app, une photo suffit.</p>`;
        if (count) count.textContent = `${l.length} aliment${l.length > 1 ? 's' : ''}`;
      };
      grid.addEventListener('click', e => { const f = e.target.closest('.food'); if (f) { const o = f.classList.toggle('open'); f.setAttribute('aria-expanded', o); } });
      q.addEventListener('input', rend);
      if (accueil) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { rend(); o.disconnect(); } }, { rootMargin: '600px' }).observe(b);
      else rend();
    });
  }

  /* Calculateurs (même formule que l'app : Mifflin-St Jeor, garde-fous) */
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  $$('[data-calc]').forEach(c => {
    const f = $('form', c), o = k => $(`[data-o="${k}"]`, c);
    const val = n => parseFloat(String(f.elements[n].value).replace(',', '.'));
    const set = (k, v) => { const el = o(k); if (el && el.innerHTML !== v) el.innerHTML = v; };
    const calc = {
      kcal() {
        const sexe = f.elements.sexe.value, age = val('age'), h = val('taille'), w = val('poids'), cible = val('vise'), act = val('activite'), rythme = val('rythme');
        if (![age, h, w, act].every(isFinite) || age < 10 || h < 100 || w < 25) return;
        const plancher = sexe === 'f' ? 1200 : 1500, r10 = n => Math.round(n / 10) * 10;
        const bmr = 10 * w + 6.25 * h - 5 * age + (sexe === 'm' ? 5 : -161);
        const keep = r10(bmr * act), min = Math.ceil(18.5 * (h / 100) ** 2);
        let kcal = Math.max(plancher, keep), reel = 0, sem = 0, warn = '';
        if (age < 18) warn = 'Avant 18 ans, Ouf ne propose pas de perte de poids : ce chiffre sert à garder ton poids.';
        else if (isFinite(cible) && cible < w && cible < min) warn = `Ce poids visé est sous un IMC de 18,5. Ouf ne descend pas sous ${min} kg pour ta taille.`;
        else if (isFinite(cible) && cible < w && rythme > 0) {
          const rate = Math.min(rythme, w * 0.01);
          kcal = r10(Math.max(plancher, keep - rate * 7700 / 7));
          reel = (keep - kcal) * 7 / 7700;
          if (reel > 0) sem = Math.ceil((w - cible) / reel); else kcal = Math.max(plancher, keep);
        }
        set('kcal', `${fr(kcal)}<small>kcal par jour</small>`);
        set('lbl', sem ? 'pour atteindre ton poids visé' : 'pour garder ton poids');
        const wEl = o('warn'); wEl.hidden = !warn; wEl.textContent = warn;
        set('keep', `${fr(keep)} kcal`);
        set('rate', reel > 0 ? `${fr(reel, reel < 0.1 ? 2 : 1)} kg` : '—');
        if (sem) { const dt = new Date(Date.now() + sem * 7 * 864e5); set('date', `${mois[dt.getMonth()]} ${dt.getFullYear()}`); } else set('date', '—');
        set('p', `${fr(Math.round(kcal * 0.2 / 4))} g`); set('g', `${fr(Math.round(kcal * 0.5 / 4))} g`); set('l', `${fr(Math.round(kcal * 0.3 / 9))} g`);
      },
      imc() {
        const h = val('taille') / 100, w = val('poids');
        if (!(h > 1 && w > 25)) return;
        const imc = w / h / h;
        const lbl = imc < 18.5 ? 'Sous le poids de forme' : imc < 25 ? 'Poids de forme' : imc < 30 ? 'Surpoids' : 'Obésité';
        set('imc', fr(imc, 1)); set('lbl', lbl);
        const x = Math.min(98, Math.max(2, imc < 18.5 ? (imc - 14) / 4.5 * 18 : imc < 25 ? 18 + (imc - 18.5) / 6.5 * 34 : imc < 30 ? 52 + (imc - 25) / 5 * 24 : 76 + (imc - 30) / 10 * 24));
        o('x').style.setProperty('--x', x + '%');
      },
      forme() {
        const h = val('taille') / 100;
        if (!(h > 1)) return;
        set('range', `${fr(Math.ceil(18.5 * h * h))} à ${fr(Math.floor(24.9 * h * h))}<small>kg</small>`);
      },
    }[c.dataset.calc];
    f.addEventListener('input', calc); f.addEventListener('change', calc); calc();
  });

  /* Aide : recherche */
  const aq = $('[data-aide-q]');
  if (aq) {
    const items = $$('details[data-q]'), vide = $('[data-aide-vide]');
    items.forEach(it => { it._s = sans(it.textContent + ' ' + (it.dataset.k || '')); });
    const racine = m => m.length > 4 ? m.slice(0, Math.max(4, m.length - 2)) : m;
    aq.addEventListener('input', () => {
      const t = sans(aq.value.trim()); let n = 0;
      items.forEach(it => { const ok = !t || t.split(/\s+/).every(m => it._s.includes(racine(m))); it.hidden = !ok; if (ok) n++; if (t && ok) it.open = true; if (!t) it.open = false; });
      $$('.aide-g[id]:not(#ecrire)').forEach(g => { g.hidden = !$$('details:not([hidden])', g).length; });
      vide.hidden = n > 0;
    });
  }

  /* Copier l'adresse (clic long ou Alt-clic gardent le mail) */
  const mail = $('[data-mail]'), copied = $('[data-copied]');
  if (mail && copied && navigator.clipboard) {
    mail.addEventListener('click', () => {
      navigator.clipboard.writeText('helloufapp@gmail.com').then(() => { copied.textContent = 'Adresse copiée.'; setTimeout(() => { copied.textContent = ''; }, 2400); }).catch(() => {});
    });
  }
})();
