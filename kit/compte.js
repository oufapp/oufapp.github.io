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
  // Un seul bouton : les alarmes partent aujourd'hui si la première (12 h) n'est pas passée, sinon demain.
  var b = $('#alarmes-btn'), info = $('#alarme-info');
  if (b) {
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
  majDates();
})();
