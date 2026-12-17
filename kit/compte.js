/* Kits par compte : copier en un appui, enregistrer les photos (feuille de partage de l'iPhone), alarmes. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var el = $('#data'), D = el ? JSON.parse(el.textContent) : null;

  // Ancien lien d'alarme (kit/compte/#p4) : on va droit à la page du post.
  function versPost() {
    var h = /^#p(\d+)$/.exec(location.hash);
    if (h && D.nums.indexOf(+h[1]) >= 0) { location.replace(h[1] + '/'); return true; }
    return false;
  }
  if (D) {
    if (versPost()) return;
    window.addEventListener('hashchange', versPost);
  }

  function toast(t) {
    var e = $('#toast'); e.textContent = t; e.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 1800);
  }
  function copier(t, ok) {
    function repli() {
      var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length);
      try { document.execCommand('copy'); } catch (e) {} a.remove(); toast(ok || 'Copié');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast(ok || 'Copié'); }, repli); else repli();
  }
  $$('[data-copie]').forEach(function (b) {
    b.addEventListener('click', function () { copier(b.getAttribute('data-copie'), b.getAttribute('data-ok')); });
  });

  // ---- enregistrer : on charge les photos d'avance, pour que l'appui ouvre tout de suite « Enregistrer » ----
  // Android : la feuille de partage n'a pas toujours « Enregistrer » ; on télécharge (les photos vont dans la galerie).
  var ANDROID = /Android/i.test(navigator.userAgent);
  var PARTAGE = !ANDROID && (function () {
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] })); } catch (e) { return false; }
  })();
  var cache = {}, prets = {};
  function fichier(x) {
    if (!cache[x.src]) cache[x.src] = fetch(x.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (b) { var f = new File([b], x.nom, { type: 'image/jpeg' }); prets[x.src] = f; return f; });
    return cache[x.src];
  }
  function prep(L) { return Promise.all(L.map(fichier)); }
  $$('[data-enreg]').forEach(function (b) {
    var L = JSON.parse(b.getAttribute("data-enreg")), t0 = b.innerHTML;
    b.addEventListener('click', function () {
      if (!PARTAGE) {
        L.forEach(function (x) { var a = document.createElement('a'); a.href = x.src; a.download = x.nom; document.body.appendChild(a); a.click(); a.remove(); });
        return;
      }
      var fs = L.map(function (x) { return prets[x.src]; });
      if (fs.every(Boolean)) {
        navigator.share({ files: fs }).then(function () {
          b.classList.remove('pret'); b.classList.add('ok'); b.textContent = b.getAttribute('data-fait') || 'Enregistré';
        }, function () {});
        return;
      }
      b.textContent = 'Un instant…';
      prep(L).then(function () { b.classList.add('pret'); b.textContent = 'Touche encore pour enregistrer'; },
        function () { b.innerHTML = t0; toast('Pas de réseau, réessaie'); });
    });
  });
  if (PARTAGE) {
    var tout = [];
    $$('[data-enreg]').forEach(function (b) { tout = tout.concat(JSON.parse(b.getAttribute('data-enreg'))); });
    prep(tout).catch(function () {});
  }

  // « J'ai posté » : retenu sur ce téléphone ; la page du compte le marque comme fait.
  $$('[data-poste]').forEach(function (a) {
    a.addEventListener('click', function () {
      var x = a.getAttribute('data-poste').split(':');
      try { localStorage.setItem('oufkit-' + x[0] + '-fait-' + x[1], '1'); } catch (e) {}
    });
  });

  // ---- alarmes et dates (page du compte) ----------------------------------------------------
  if (!D) return;
  var K = 'oufkit-' + D.slug + '-';
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var dit = function (d) { return JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]; };
  var get = function (k) { try { return localStorage.getItem(K + k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(K + k, v); } catch (e) {} };

  function majDates() {
    var x = get('debut'); if (!x) return;
    var d0 = new Date(x + 'T00:00:00'), t = new Date(); t.setHours(0, 0, 0, 0);
    $$('.jour').forEach(function (j) {
      var d = new Date(d0); d.setDate(d.getDate() + (+j.getAttribute('data-j')) - 1);
      var auj = +d === +t;
      $('.date', j).textContent = '· ' + dit(d) + (auj ? ', aujourd’hui' : '');
      j.classList.toggle('auj', auj);
    });
  }
  // ---- kits à vraies dates (heure du téléphone = heure française) : prochain post, faits, passés ----
  function quand(s) { var m = /(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(s); return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); }
  function majPosts() {
    var now = new Date(), t0 = new Date(now); t0.setHours(0, 0, 0, 0);
    var ecart = function (d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return Math.round((x - t0) / 864e5); };
    $$('.jour[data-d]').forEach(function (j) {
      var k = ecart(quand(j.getAttribute('data-d') + 'T00:00'));
      j.classList.toggle('auj', k === 0);
      $('.date', j).textContent = k === 0 ? '· aujourd’hui' : k === 1 ? '· demain' : '';
    });
    var L = $$('.lp[data-t]').map(function (a) { return { a: a, num: +a.getAttribute('data-num'), t: quand(a.getAttribute('data-t')) }; });
    var prochain = null;
    L.forEach(function (p, i) {
      var fin = new Date(p.t.getTime() + 2 * 3600e3), suiv = L[i + 1];   // 2 h pour poster, jamais au-delà du post suivant
      if (suiv && suiv.t < fin) fin = suiv.t;
      var fait = !!(D.faits && D.faits[p.num]) || get('fait-' + p.num) === '1';
      var etat = fait ? 'fait' : now >= fin ? 'passe' : now >= p.t ? 'maintenant' : 'avenir';
      p.a.classList.remove('fait', 'passe', 'maintenant', 'avenir'); p.a.classList.add(etat);
      $('.etat', p.a).textContent = { fait: 'Fait', passe: 'Passé', maintenant: 'Maintenant', avenir: '' }[etat];
      p.etat = etat;
      if (!prochain && (etat === 'maintenant' || etat === 'avenir')) prochain = p;
    });
    var q = $('#prochain-quand'), tx = $('#prochain-txt'), sur = $('#prochain-sur'), bt = $('#prochain-btn');
    if (!q) return;
    if (prochain) {
      var k = ecart(prochain.t), jour = k === 0 ? 'aujourd’hui' : k === 1 ? 'demain' : dit(prochain.t);
      q.textContent = prochain.etat === 'maintenant' ? 'À poster maintenant' : 'Prochain post';
      tx.textContent = jour.charAt(0).toUpperCase() + jour.slice(1) + ', ' + $('b', prochain.a).textContent;
      sur.textContent = $('small', prochain.a).textContent;
      bt.href = prochain.a.getAttribute('href'); bt.hidden = false;
    } else {
      q.textContent = 'Ce kit est terminé'; tx.textContent = 'Plus de post à faire'; sur.textContent = ''; bt.hidden = true;
    }
  }
  if (D.fixe) {
    majPosts(); setInterval(majPosts, 60000);
    window.addEventListener('pageshow', majPosts);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) majPosts(); });
  }

  // Un seul bouton : les alarmes partent aujourd'hui si la première (12 h) n'est pas passée, sinon demain.
  // Kits à vraies dates : toujours le même calendrier (les alarmes déjà passées ne sonnent pas).
  var b = $('#alarmes-btn'), info = $('#alarme-info');
  if (b && D.fixe) {
    b.href = 'alarmes-' + D.fixe + '.ics';
    if (ANDROID) { var a3 = $('#android'); if (a3) a3.hidden = false; }
    info.textContent = 'Une alarme à chaque post, à l’heure française.';
  } else if (b) {
    var now = new Date(), lim = new Date(now); lim.setHours(12, D.m || 0, 0, 0); lim.setMinutes(lim.getMinutes() - 10);
    var dans = now < lim ? 0 : 1, d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + dans);
    var x = iso(d), h0 = '12\u00a0h' + (D.m ? '\u00a0' + pad(D.m) : '');
    if (D.debuts.indexOf(x) < 0) {
      b.hidden = true; info.textContent = 'Écris-nous sur TikTok (@helloufapp), on te remet des alarmes.';
    } else {
      b.href = 'alarmes-' + x + '.ics';
      if (ANDROID) { var a2 = $('#android'); if (a2) a2.hidden = false; }
      info.textContent = get('debut') ? 'Déjà ajoutées : tes alarmes partent le ' + dit(new Date(get('debut') + 'T00:00:00')) + '.'
        : 'Première alarme ' + (dans ? 'demain' : 'aujourd’hui') + ', à ' + h0 + '.';
      b.addEventListener('click', function () { set('debut', x); majDates(); info.textContent = 'Puis touche «\u00a0Tout ajouter\u00a0».'; });
    }
  }
  if (!D.fixe) majDates();
})();
