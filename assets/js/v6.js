/* Ouf v6 : premier écran vivant, scènes qui se jouent à l'écran, cartes qui s'empilent, crible, appuis animés. Rien n'est calculé au défilement. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* Filet de sécurité : si l'animation d'entrée ne démarre pas, le premier écran s'affiche quand même */
  setTimeout(() => document.documentElement.classList.add('pret'), 1900);

  /* La phrase s'allume toute seule, mot après mot, quand elle arrive à l'écran (rien n'est lié au défilement) */
  if (!calme && 'IntersectionObserver' in window) $$('[data-say]').forEach(say => {
    let n = 0;
    const coupe = el => [...el.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/( +)/).forEach(t => {
          if (!t) return;
          if (t.trim() === '') { f.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span');
          s.className = 'w'; s.textContent = t; s.style.setProperty('--i', n++); f.appendChild(s);
        });
        el.replaceChild(f, c);
      } else if (c.nodeType === 1) {
        if (c.classList.contains('oufl')) { c.classList.add('w'); c.style.setProperty('--i', n++); } else coupe(c);
      }
    });
    coupe(say);
    say.classList.add('mots');
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { say.classList.add('lu'); o.disconnect(); } }), { threshold: .4 }).observe(say);
  });

  /* Les grandes cartes s'empilent : chacune se cale en haut, reste lisible un moment, puis la suivante glisse dessus.
     La hauteur de chaque carte est donnée au style une fois ; rien n'est calculé au défilement. */
  const tas = $('.a-stack');
  if (tas && !calme && CSS.supports('position', 'sticky')) {
    const cartes = $$('.a-card', tas);
    cartes.forEach((c, i) => c.style.setProperty('--i', i));
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(es => es.forEach(e => e.target.style.setProperty('--h', Math.round(e.target.offsetHeight) + 'px')));
      cartes.forEach(c => ro.observe(c));
    }
    tas.classList.add('js');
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
      if (!e.isIntersecting) return;
      if (e.intersectionRatio < .15 || s.dataset.vu) return;
      s.dataset.vu = '1';
      pretes(s).then(() => { if (s.dataset.vu) s.classList.add('on'); });
    }), { threshold: [0, .15] });
    svs.forEach(s => { proche.observe(s); joue.observe(s); });
  }

  /* Les lettres « ouf » : elles tombent la première fois qu'on les voit en entier, puis bougent ; elles s'écrasent sous le doigt */
  $$('.fin7-ouf, .a-h1 .oufl, .a-mid .oufl, .a-avis .oufl').forEach(g => {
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

  /* Premier écran vivant, en calques (voir hero_calques.py) : l'ombre au sol, la loutre, le téléphone, son bras par-dessus.
     Elle respire et cligne des yeux. Puis elle prend son élan, tape l'anneau, les calories tournent comme dans l'app,
     tout éclate autour de l'anneau et elle cligne des yeux, contente. Elle ne saute jamais. Tout part de la même horloge ; rien n'est calculé au défilement. */
  const hv = $('[data-hv]');
  if (hv) {
    const planche = new Image();
    planche.src = 'assets/scene/hero-chiffres.webp';
    const attends = ms => new Promise(r => setTimeout(r, ms));
    const charge = Promise.race([Promise.all([...$$('img', hv), planche].map(im => im.decode().catch(() => 1))), attends(4000)]);
    if (calme || !Element.prototype.animate || !('IntersectionObserver' in window) || !document.timeline) charge.then(() => hv.classList.add('la'));
    else {
      const D = hv.dataset, P0 = +D.p0, KC = +D.kcal, BR = +D.brule, AV = +D.avant, AP = +D.apres;
      const arc = $('.hv-an path', hv), an = $('.hv-an', hv), ch = $('[data-ch]', hv), nb = $('[data-nb]', hv), onde = $('.hv-onde', hv), trou = $('.hv-trou', hv);
      const corps = $('.hv-corps', hv), brasW = $('.hv-bras', hv), main = $('.hv-m', hv), yeux = $('.hv-y', hv), tel = $('.hv-tel', hv), clic = $('.hv-clic', hv);
      const film = $('.hv-film', hv), tient = $('.hv-tient', hv), ecr = $('.hv-ecr', hv);
      const halos = $$('.hv-halo', hv), rayons = $$('.hv-eclat path', hv);
      const LARG = ch.dataset.larg.split(',').map(Number), OFF = ch.dataset.off.split(',').map(Number), TOT = +ch.dataset.tot;
      const DX = +main.dataset.dx, DY = +main.dataset.dy, ET = +main.dataset.etire, PE = +main.dataset.penche;
      const S0 = P0 - .012;
      let aff = '', mang = AV;
      /* Affiche l'état pour « m » kcal mangées : les chiffres en feutre, l'arc de l'anneau, le nombre « mangées » */
      const pose = m => {
        mang = m;
        const net = m - BR, reste = String(Math.max(0, Math.round(KC - net)));
        if (reste !== aff) {
          while (ch.children.length < reste.length) ch.appendChild(document.createElement('i'));
          while (ch.children.length > reste.length) ch.lastChild.remove();
          [...reste].forEach((c, i) => {
            if (aff.length === reste.length && aff[i] === c) return;
            const el = ch.children[i], w = LARG[c];
            el.style.aspectRatio = w;
            el.style.backgroundSize = (TOT / w * 100).toFixed(2) + '% 100%';
            el.style.backgroundPositionX = (OFF[c] / (TOT - w) * 100).toFixed(3) + '%';
          });
          aff = reste;
        }
        arc.style.strokeDasharray = Math.max(.012, net / KC - S0).toFixed(4) + ' 1';
        const t = String(Math.round(m));
        if (nb.textContent !== t) nb.textContent = t;
      };
      arc.style.strokeDashoffset = (-S0).toFixed(4);
      pose(AV);
      /* Le compteur tourne entre deux instants de l'horloge des animations */
      const compte = (de, vers, ms, debut) => new Promise(fin => {
        const pas = t => {
          if (t < debut) return requestAnimationFrame(pas);
          const k = clamp((t - debut) / ms);
          pose(de + (vers - de) * ease(k));
          if (k < 1) requestAnimationFrame(pas); else fin();
        };
        requestAnimationFrame(pas);
      });

      const EO = 'cubic-bezier(.2,.7,.3,1)', EI = 'cubic-bezier(.6,0,.9,.45)', EIO = 'ease-in-out', LIN = 'linear';
      const lance = (el, cles, opt, t0) => { const a = el.animate(cles, opt); a.startTime = t0; return a; };
      /* Le corps et le bras bougent ensemble : même pivot (ses pieds), mêmes images clés, même instant de départ */
      const ensemble = (cles, opt, t0) => [corps, brasW].map(el => lance(el, cles, opt, t0))[0];
      const maintenant = () => document.timeline.currentTime ?? performance.now();
      let vu = false, enCours = false, calmeJusqua = 0;

      /* Le grand geste. T : durée ; C : l'instant où ses doigts touchent l'anneau ; F : la fin du compte */
      const T = 2420, C = 500, F = C + 1000;
      const joue = () => {
        if (enCours || !hv.classList.contains('pret')) return;
        enCours = true;
        const t0 = maintenant(), U = hv.clientWidth / 100;      /* U : 1 % de la largeur de la scène, en pixels */
        const k = (ms, x, y, r, sx, sy, easing) => ({ offset: ms / T, easing: easing || EIO,
          transform: `translate(${(x * U).toFixed(2)}px,${(y * U).toFixed(2)}px) rotate(${r}deg) scale(${sx},${sy})` });
        const b = (ms, x, y, r, s, easing) => ({ offset: ms / T, easing: easing || EIO, transform: `translate(${x}%,${y}%) rotate(${r}deg) scaleX(${s})` });
        const geste = ensemble([
          k(0, 0, 0, 0, 1, 1, EO),
          k(90, 0, 0, 0, .99, 1.018),                           /* elle se redresse : elle a vu l'anneau */
          k(330, 0, 0, -1.3, 1.03, .945, LIN),                  /* l'élan : elle s'écrase et part en arrière */
          k(400, 0, 0, -1.5, 1.034, .938, EI),
          k(C, 0, 0, PE, .98, 1.035, EO),                       /* elle se détend vers le téléphone */
          k(C + 90, 0, 0, PE + .55, 1.014, .984),               /* le choc */
          k(C + 220, 0, 0, PE, 1, 1),
          k(C + 450, 0, 0, PE, .994, 1.014),                    /* les chiffres tournent : elle trépigne */
          k(C + 680, 0, 0, PE, 1.004, .992),
          k(C + 900, 0, 0, PE, .994, 1.014),
          k(F, 0, 0, PE, 1, 1),
          k(F + 320, 0, 0, 0, 1.008, .99, EO),                  /* elle revient à sa place, sans sauter */
          k(F + 600, 0, 0, 0, .998, 1.005),
          k(T, 0, 0, 0, 1, 1)
        ], { duration: T }, t0);
        lance(main, [
          b(0, 0, 0, 0, 1, EO),
          b(90, 0, -.6, -1, 1),
          b(330, -7.6, -1.1, -8, .93, LIN),                     /* le bras part en arrière */
          b(400, -8.4, -1.3, -9, .92, EI),
          b(470, DX * .62, DY * .6, -1, 1.2, LIN),              /* et file vers l'anneau, étiré par la vitesse */
          b(C, DX, DY, 0, ET, EO),
          b(C + 70, DX, DY, 0, ET + .04),                       /* le doigt s'enfonce */
          b(C + 210, DX, DY, 0, ET),
          b(F, DX, DY, 0, ET),
          b(F + 320, 0, 0, 0, 1),                               /* la main revient sur le bord du téléphone */
          b(T, 0, 0, 0, 1)
        ], { duration: T }, t0);
        const o = ms => ms / T;
        lance(yeux, [                                           /* elle cligne en voyant l'anneau, puis deux fois, contente, quand le compte est fini */
          { opacity: 0 }, { opacity: 0, offset: o(20) }, { opacity: 1, offset: o(70) }, { opacity: 1, offset: o(130) }, { opacity: 0, offset: o(200) },
          { opacity: 0, offset: o(F + 130) }, { opacity: 1, offset: o(F + 190) }, { opacity: 1, offset: o(F + 450) }, { opacity: 0, offset: o(F + 540) },
          { opacity: 0, offset: o(F + 700) }, { opacity: 1, offset: o(F + 750) }, { opacity: 1, offset: o(F + 800) }, { opacity: 0, offset: o(F + 870) }, { opacity: 0 }
        ], { duration: T }, t0);
        /* Au contact : le téléphone encaisse, l'anneau gonfle, une onde part du doigt, « clic ! » */
        lance(tel, [{ transform: 'rotate(0deg)', easing: 'ease-out' }, { transform: 'rotate(.6deg)', offset: .16 }, { transform: 'rotate(-.22deg)', offset: .46 },
          { transform: 'rotate(.08deg)', offset: .74 }, { transform: 'rotate(0deg)' }], { duration: 480, delay: C }, t0);
        lance(an, [{ transform: 'scale(1)', easing: 'ease-out' }, { transform: 'scale(1.045)', offset: .3 }, { transform: 'scale(.992)', offset: .65 }, { transform: 'scale(1)' }], { duration: 420, delay: C }, t0);
        lance(onde, [{ opacity: .95, scale: .25 }, { opacity: 0, scale: 2.7 }], { duration: 640, delay: C, easing: EO }, t0);
        lance(clic, [
          { opacity: 0, transform: 'rotate(-13deg) scale(.4)', easing: 'ease-out' },
          { opacity: 1, transform: 'rotate(-5deg) scale(1.16)', offset: .15 },
          { opacity: 1, transform: 'rotate(-7deg) scale(1)', offset: .29 },
          { opacity: 1, transform: 'rotate(-7deg) scale(1)', offset: .76, easing: 'ease-in' },
          { opacity: 0, transform: 'translateY(-16%) rotate(-7deg) scale(1)' }
        ], { duration: 900, delay: C - 10 }, t0);
        /* L'appui, comme dans l'app : la loutre du hublot et ses pattes descendent, le chiffre s'écrase sous elles, deux fois */
        const deux = v => [{ transform: 'none', easing: EIO }, { transform: v, offset: .173, easing: EIO }, { transform: 'none', offset: .4, easing: EIO }, { transform: v, offset: .573, easing: EIO }, { transform: 'none' }];
        [film, tient].forEach(el => lance(el, deux('translateY(3.1%)'), { duration: 750, delay: C }, t0));
        lance(ecr, deux('scale(1.035,.9)'), { duration: 750, delay: C }, t0);
        /* À la fin du compte : le chiffre bondit, l'anneau gonfle, deux halos et des rayons éclatent */
        lance(ecr, [{ transform: 'scale(1)', easing: 'ease-out' }, { transform: 'scale(1.18)', offset: .28 }, { transform: 'scale(.965)', offset: .62 }, { transform: 'scale(1)' }], { duration: 440, delay: F }, t0);
        lance(an, [{ transform: 'scale(1)', easing: 'ease-out' }, { transform: 'scale(1.06)', offset: .32 }, { transform: 'scale(1)' }], { duration: 400, delay: F }, t0);
        halos.forEach((h, i) => lance(h, [{ opacity: .6, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${1.2 + i * .16})` }], { duration: 640, delay: F + i * 110, easing: EO }, t0));
        const trait = (ps, quand, pas) => ps.forEach((p, i) => lance(p, [{ strokeDashoffset: 1, opacity: 1, easing: 'ease-out' }, { strokeDashoffset: 0, opacity: 1, offset: .42, easing: 'ease-in' },
          { strokeDashoffset: -1, opacity: 1 }], { duration: 480, delay: quand + i * pas }, t0));
        trait(rayons, F + 30, 16);
        if (mang !== AV) compte(mang, AV, 300, t0);             /* on rejoue : le compteur revient à « avant le repas » pendant l'élan */
        compte(AV, AP, 1000, t0 + C);
        geste.finished.catch(() => 1).then(() => { enCours = false; calmeJusqua = performance.now() + 2400; });
      };

      /* Au repos, elle respire et cligne des yeux, rien d'autre (il ne veut pas qu'elle saute) */
      const cligne = () => {
        const d = Math.random() < .25 ? 420 : 190, t0 = maintenant();
        lance(yeux, d === 190 ? [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .58 }, { opacity: 0 }]
          : [{ opacity: 0 }, { opacity: 1, offset: .14 }, { opacity: 1, offset: .26 }, { opacity: 0, offset: .45 }, { opacity: 0, offset: .58 }, { opacity: 1, offset: .72 }, { opacity: 1, offset: .84 }, { opacity: 0 }], { duration: d }, t0);
      };
      const libre = () => vu && !enCours && !document.hidden && performance.now() > calmeJusqua;
      const boucle = (fn, mini, maxi) => { const suite = () => { if (libre()) fn(); setTimeout(suite, mini + Math.random() * (maxi - mini)); }; setTimeout(suite, mini + Math.random() * (maxi - mini)); };

      hv.addEventListener('click', joue);
      charge.then(() => {
        hv.classList.add('la', 'pret', 'vit');
        new IntersectionObserver(es => es.forEach(e => { vu = e.isIntersecting; hv.classList.toggle('dort', !vu); })).observe(hv);   /* hors de l'écran, tout s'arrête */
        new IntersectionObserver((es, ob) => es.forEach(e => {
          if (e.intersectionRatio < .7) return;
          ob.disconnect();
          setTimeout(joue, performance.now() < 2600 ? 950 : 260);  /* à l'arrivée : après la chute des lettres */
        }), { threshold: [0, .7, 1] }).observe(trou);
        boucle(cligne, 2100, 4800);
      });
    }
  }

  /* Et tout le reste : les points suivent la carte qu'on regarde */
  const car = $('[data-car]'), pts = $$('[data-car-p] i');
  if (car && pts.length && 'IntersectionObserver' in window) {
    const its = $$('.car-i', car), vus = new Map();
    const maj = () => {
      let ici = 0, r = -1;
      its.forEach((it, i) => { const v = vus.get(it) || 0; if (v > r + .01) { r = v; ici = i; } });
      if (car.scrollLeft + car.clientWidth >= car.scrollWidth - 6 && car.scrollLeft > 6) ici = its.length - 1;
      pts.forEach((p, i) => p.classList.toggle('ici', i === ici));
    };
    const io = new IntersectionObserver(es => { es.forEach(e => vus.set(e.target, e.intersectionRatio)); maj(); }, { root: car, threshold: [0, .2, .4, .6, .8, 1] });
    its.forEach(it => io.observe(it));
    car.addEventListener('scroll', maj, { passive: true });
    maj();
  }

  /* Les étoiles et le logo s'écrasent sous le doigt */
  /* Les étoiles des avis arrivent quand on les a sous les yeux, pas avant */
  const av = $('[data-avis]');
  if (av) {
    if (calme || !('IntersectionObserver' in window)) av.classList.add('la');
    else new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { av.classList.add('la'); o.disconnect(); } }), { rootMargin: '0px 0px -14% 0px', threshold: 1 }).observe(av);
  }

  $$('[data-avis] img, .a-say .oufl img').forEach(im => im.addEventListener('pointerdown', () => {
    im.classList.add('pouf'); setTimeout(() => im.classList.remove('pouf'), 140);
  }));

  /* Chaque appui se voit : ce qu'on touche s'enfonce, puis rebondit.
     Au doigt, on attend un instant avant d'enfoncer : si c'est un défilement qui commence, rien ne bouge. */
  if (!calme && Element.prototype.animate) {
    const CIBLE = 'a, button, summary';
    let bas = null, att = 0, vise = null;
    const enfonce = el => {
      const inl = getComputedStyle(el).display === 'inline', k = el.offsetWidth > 220 ? .95 : .86;
      const a = el.animate(inl ? [{ opacity: 1 }, { opacity: .4 }] : [{ scale: 1 }, { scale: k }], { duration: 100, easing: 'ease-out', fill: 'forwards' });
      bas = { el, a, inl, k };
    };
    const lache = () => {
      if (!bas) return;
      const { el, a, inl, k } = bas;
      bas = null;
      a.finished.catch(() => 1).then(() => {
        el.animate(inl ? [{ opacity: .4 }, { opacity: 1 }] : [{ scale: k }, { scale: 1 + (1 - k) * .45, offset: .5 }, { scale: 1 }], { duration: inl ? 280 : 460, easing: 'cubic-bezier(.3,1.4,.5,1)' });
        a.cancel();
      });
    };
    const annule = () => { clearTimeout(att); att = 0; vise = null; };
    addEventListener('pointerdown', e => {
      const el = e.target.closest && e.target.closest(CIBLE);
      if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
      annule(); lache();
      if (e.pointerType === 'touch') { vise = el; att = setTimeout(() => { att = 0; enfonce(el); }, 75); }
      else enfonce(el);
    }, { passive: true });
    addEventListener('pointerup', () => { if (att && vise) { const el = vise; annule(); enfonce(el); } lache(); }, { passive: true });
    ['pointercancel', 'blur'].forEach(n => addEventListener(n, () => { annule(); lache(); }, { passive: true }));
  }

})();
