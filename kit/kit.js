/* Kit clipper Ouf : affiche les 21 posts, enregistre les photos, copie la légende, envoie le lien, met les alarmes. */
(function () {
  var D = JSON.parse(document.getElementById('data').textContent);
  var K = 'oufkit-' + D.slug + '-';
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var get = function (k) { try { return localStorage.getItem(K + k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(K + k, v); } catch (e) {} };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function toast(t) {
    var e = $('#toast'); e.textContent = t; e.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 1800);
  }
  function copier(t, ok) {
    function repli() {
      var a = el('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length);
      try { document.execCommand('copy'); } catch (e) {} a.remove(); toast(ok || 'Copié');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast(ok || 'Copié'); }, repli); else repli();
  }

  // ---- début de la semaine et dates -------------------------------------------------------
  function debut() { var d = get('debut'); return d ? new Date(d + 'T00:00:00') : null; }
  function dateDuJour(j) { var d = debut(); if (!d) return null; d.setDate(d.getDate() + j - 1); return d; }
  function dit(d) { return JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]; }

  function ics(depart) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ouf//Kit clippers//FR', 'METHOD:PUBLISH', 'X-WR-CALNAME:Ouf · mes posts'];
    var d0 = new Date(depart + 'T00:00:00');
    D.posts.forEach(function (p) {
      var d = new Date(d0); d.setDate(d.getDate() + p.jour - 1);
      var s = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()), u = location.origin + location.pathname + '#p' + p.num;
      L.push('BEGIN:VEVENT', 'UID:ouf-' + D.slug + '-' + depart + '-p' + p.num + '@oufapp.com', 'DTSTAMP:20261217T000000Z',
        'DTSTART:' + s + 'T' + pad(p.h) + '0000', 'DTEND:' + s + 'T' + pad(p.h) + '1500',
        'SUMMARY:Ouf · post ' + p.num + ' sur 21 (' + p.heure + ')', 'DESCRIPTION:Ouvre ton kit et poste : ' + u, 'URL:' + u,
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Ouf : c’est l’heure de poster', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR'); return L.join('\r\n') + '\r\n';
  }
  function alarmes(depart) {
    set('debut', depart);
    var fin = new Date('2027-01-30T00:00:00'), d = new Date(depart + 'T00:00:00');
    if (d >= new Date('2026-12-17T00:00:00') && d <= fin) { location.href = 'alarmes-' + depart + '.ics'; }
    else {
      var a = el('a'); a.href = URL.createObjectURL(new Blob([ics(depart)], { type: 'text/calendar' })); a.download = 'ouf-alarmes.ics';
      document.body.appendChild(a); a.click(); a.remove();
    }
    setTimeout(majDates, 300);
  }
  var now = new Date(), demain = new Date(now); demain.setDate(now.getDate() + 1);
  var bA = $('#aujourdhui'), bD = $('#demain');
  if (now.getHours() >= 11) { bA.remove(); bD.parentNode.style.gridTemplateColumns = '1fr'; }
  bA && bA.addEventListener('click', function (e) { e.preventDefault(); alarmes(iso(now)); });
  bD.addEventListener('click', function (e) { e.preventDefault(); alarmes(iso(demain)); });

  // ---- pseudo -----------------------------------------------------------------------------
  function pseudo() { return D.pseudo ? '@' + D.pseudo.replace(/^@/, '') : (get('pseudo') || ''); }
  if (!D.pseudo) {
    $('#qui').hidden = !!get('pseudo');
    $('#qui-form').addEventListener('submit', function (e) {
      e.preventDefault(); var v = OufForms.pseudo($('#qui-pseudo').value); if (!v) return;
      set('pseudo', v); $('#qui').hidden = true; toast('C’est noté, ' + v);
    });
  }

  // ---- les posts --------------------------------------------------------------------------
  var zone = $('#jours');
  for (var j = 1; j <= 7; j++) {
    var sec = el('section', 'jour'); sec.id = 'jour' + j;
    sec.appendChild(el('h2', '', 'Jour ' + j + ' <span class="date" data-j="' + j + '"></span>'));
    D.posts.filter(function (p) { return p.jour === j; }).forEach(function (p) { sec.appendChild(carte(p)); });
    zone.appendChild(sec);
  }

  function carte(p) {
    var a = el('article', 'post'); a.id = 'p' + p.num;
    a.appendChild(el('div', 'meta', '<span class="heure">' + p.heure + '</span><span class="tag v">' + esc(p.angle) + '</span><span class="num">Post ' + p.num + ' sur 21</span>'));
    var film = el('div', 'film');
    p.images.forEach(function (im, i) {
      var b = el('button', '', '<img loading="lazy" decoding="async" alt="Photo ' + (i + 1) + '" src="' + im.t + '"><i>' + (i + 1) + '</i>');
      b.type = 'button'; b.addEventListener('click', function () { voir(p, i); }); film.appendChild(b);
    });
    a.appendChild(film);
    var save = el('button', 'btn', 'Enregistrer les ' + p.images.length + ' photos'); save.type = 'button';
    save.addEventListener('click', function () { enregistrer(p, save); });
    a.appendChild(save);
    var leg = el('div', 'leg'); leg.textContent = p.legende;
    var cp = el('button', 'btn', 'Copier la légende'); cp.type = 'button';
    cp.addEventListener('click', function () { copier(p.legende, 'Légende copiée'); });
    leg.appendChild(cp); a.appendChild(leg);
    if (p.commentaire) {
      var c = el('div', 'com', '<b>Commentaire à épingler&nbsp;:</b> ' + esc(p.commentaire) + ' ');
      var cb = el('button', '', 'Copier'); cb.type = 'button'; cb.addEventListener('click', function () { copier(p.commentaire, 'Commentaire copié'); });
      c.appendChild(cb); a.appendChild(c);
    }
    var env = el('form', 'envoi');
    env.innerHTML = '<p>Posté&nbsp;? Colle le lien de ton post&nbsp;:</p><div class="ligne"><input type="url" inputmode="url" placeholder="https://www.tiktok.com/…" autocomplete="off" required><button class="btn">Envoyer</button></div>';
    env.addEventListener('submit', function (e) { e.preventDefault(); envoyer(p, env, a); });
    a.appendChild(env);
    if (get('fait' + p.num)) marquer(env, a, get('fait' + p.num));
    return a;
  }

  function marquer(env, a, lien) {
    a.classList.add('fait'); env.classList.add('fait');
    env.innerHTML = '<p><span class="coche"></span>Lien envoyé. Merci&nbsp;!</p>';
    majMaintenant();
  }
  function envoyer(p, env, a) {
    var lien = env.querySelector('input').value.trim(), qui = pseudo();
    if (!/^https?:\/\//i.test(lien)) { toast('Colle le lien du post'); return; }
    if (!qui) { $('#qui').hidden = false; $('#qui').scrollIntoView(); toast('Mets d’abord ton pseudo'); return; }
    var b = env.querySelector('button'); b.disabled = true; b.textContent = '…';
    OufForms.envoyer('poste', { pseudo: qui, lien: lien, post: 'Kit ' + D.slug + ' · post ' + p.num + ' (jour ' + p.jour + ', ' + p.heure + ') · ' + p.carrousel })
      .then(function () { set('fait' + p.num, lien); marquer(env, a, lien); toast('Lien envoyé'); })
      .catch(function () { b.disabled = false; b.textContent = 'Envoyer'; toast('Pas de réseau, réessaie'); });
  }

  // ---- enregistrer les photos ---------------------------------------------------------------
  function prep(p) {
    if (!p._f) p._f = Promise.all(p.images.map(function (im, i) {
      return fetch(im.f).then(function (r) { return r.blob(); }).then(function (b) {
        return new File([b], 'ouf-post' + p.num + '-' + (i + 1) + '.jpg', { type: 'image/jpeg' });
      });
    })).then(function (f) { p._ok = f; return f; });
    return p._f;
  }
  function peutPartager() { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] })); } catch (e) { return false; } }
  var PARTAGE = peutPartager();
  function enregistrer(p, b) {
    if (!PARTAGE) { voir(p, 0); return; }
    if (p._ok) {
      navigator.share({ files: p._ok }).then(function () { b.classList.remove('pret'); b.textContent = 'Photos enregistrées'; }, function () {});
      return;
    }
    b.textContent = 'Préparation des photos…';
    prep(p).then(function () { b.classList.add('pret'); b.textContent = 'Touche encore pour enregistrer'; }, function () { voir(p, 0); b.textContent = 'Enregistrer les ' + p.images.length + ' photos'; });
  }
  // On prépare en avance le post que l'on regarde.
  if (PARTAGE && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var p = D.posts[+e.target.id.slice(1) - 1];
        clearTimeout(p._t);
        if (e.isIntersecting) p._t = setTimeout(function () { prep(p); }, 1200);
      });
    }, { threshold: .55 });
    document.querySelectorAll('.post').forEach(function (a) { io.observe(a); });
  }

  // ---- voir les photos en grand ------------------------------------------------------------
  var visu = $('#visu'), rail = $('.rail', visu);
  function voir(p, i) {
    rail.innerHTML = p.images.map(function (im, k) { return '<img alt="Photo ' + (k + 1) + '" src="' + im.f + '">'; }).join('');
    visu.hidden = false; document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { var t = rail.children[i]; if (t) rail.scrollLeft = t.offsetLeft - (rail.clientWidth - t.clientWidth) / 2; });
  }
  $('.fermer', visu).addEventListener('click', function () { visu.hidden = true; document.body.style.overflow = ''; });

  // ---- aujourd'hui -------------------------------------------------------------------------
  function majDates() {
    document.querySelectorAll('.date').forEach(function (s) { var d = dateDuJour(+s.dataset.j); s.textContent = d ? dit(d) : ''; });
    majMaintenant();
  }
  function majMaintenant() {
    var m = $('#maintenant'), d0 = debut(); if (!d0) { m.hidden = true; return; }
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var j = Math.round((t - d0) / 864e5) + 1;
    m.hidden = false; $('#debut').querySelector('small').textContent = 'Alarmes ajoutées pour une semaine qui commence le ' + dit(d0) + '. Tu peux les remettre si besoin.';
    if (j < 1) { m.innerHTML = '<h2>Tu commences ' + (j === 0 ? 'demain' : 'le ' + dit(d0)) + '</h2><p>Premier post à 12 h. Ton alarme sonnera.</p>'; return; }
    if (j > 7) { m.innerHTML = '<h2>Ta semaine est finie. Bravo&nbsp;!</h2><p>On compte tes vues et on te paie sur PayPal.</p>'; return; }
    var ps = D.posts.filter(function (p) { return p.jour === j; });
    m.innerHTML = '<h2>Aujourd’hui, jour ' + j + '</h2><p>' + dit(t) + '</p><div class="liste">' + ps.map(function (p) {
      var f = get('fait' + p.num);
      return '<a href="#p' + p.num + '"' + (f ? ' class="fait"' : '') + '><span>' + p.heure + ' · ' + esc(p.angle) + '</span><small>' + (f ? 'Envoyé' : 'À poster') + '</small></a>';
    }).join('') + '</div>';
  }
  majDates();
})();
