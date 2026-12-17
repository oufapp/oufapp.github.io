/* Envoi des formulaires Ouf vers les Google Forms du projet (les réponses arrivent dans le tableau « Ouf · Clippers »). */
window.OufForms = {
  participe: { id: '1FAIpQLScOU3mZnRkhzkn81X3qItvy-oRottYZY30UYz6fC75yEWRpLA', tiktok: '1892025801', insta: '516885065', abonnes: '33813996', paypal: '1344103640' },
  poste: { id: '1FAIpQLSfDBD9uIPko1AbdlNVXOoWo5ZsR_jiRXKnKJr8gVpKe52PiZw', pseudo: '711375451', lien: '1424817286', post: '246134697' },
  envoyer: function (form, valeurs) {
    var f = this[form], b = new URLSearchParams();
    Object.keys(valeurs).forEach(function (k) { if (valeurs[k] !== undefined && valeurs[k] !== '') b.append('entry.' + f[k], valeurs[k]); });
    return fetch('https://docs.google.com/forms/d/e/' + f.id + '/formResponse', { method: 'POST', mode: 'no-cors', body: b });
  },
  // Le script Google (onglet « Kits » du tableau) qui donne à chaque pseudo son numéro de kit, une seule fois.
  kit: { url: '' },
  demanderKit: function (pseudo) {
    var u = this.kit.url;
    if (!u) return Promise.resolve(null);
    var minuterie = new Promise(function (ok) { setTimeout(function () { ok(null); }, 15000); });
    var appel = fetch(u, { method: 'POST', body: pseudo }).then(function (r) { return r.json(); })
      .then(function (d) { return d && /^(c\d{2}|tristan(-\d)?)$/.test(d.kit || '') ? d.kit : null; }, function () { return null; });
    return Promise.race([appel, minuterie]);
  },
  pseudo: function (t) { t = (t || '').trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//i, '').replace(/\/.*$/, '').replace(/^@?/, '@'); return t === '@' ? '' : t; }
};
