(async () => {
  try {
    const cfg = (await window.db.ref('abella/settings').once('value')).val() || {};
    if (cfg.slogan) document.getElementById('slogan').textContent = cfg.slogan;
    const wa = String(cfg.whatsapp || '').replace(/\D/g, '');
    if (wa.length >= 12) document.querySelectorAll('.js-wa').forEach(a => a.href = 'https://wa.me/' + wa);
    if (/^https:\/\//.test(cfg.instagram || '')) document.querySelectorAll('.js-ig').forEach(a => a.href = cfg.instagram);
    const hero = cfg.bannerHeroUrl && window.resolverImagemFirebase(cfg.bannerHeroUrl);
    if (hero) document.querySelector('.hero').style.setProperty('--hero-img', `url("${hero}")`);
  } catch (e) { console.error(e); }
})();
