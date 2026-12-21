(async () => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ler = async n => (await window.db.ref('abella/' + n).once('value')).val() || {};
  const img = u => window.resolverImagemFirebase(u);
  const seguro = u => { try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
  ler('settings').then(cfg => {
    if (cfg.slogan) $('slogan').textContent = cfg.slogan;
    const wa = String(cfg.whatsapp || '').replace(/\D/g, '');
    if (wa.length >= 12) document.querySelectorAll('.js-wa').forEach(a => a.href = 'https://wa.me/' + wa);
    if (/^https:\/\//.test(cfg.instagram || '')) document.querySelectorAll('.js-ig').forEach(a => a.href = cfg.instagram);
    if (cfg.bannerHeroUrl) document.querySelector('.hero').style.setProperty('--hero-img', `url("${img(cfg.bannerHeroUrl)}")`);
  }).catch(console.error);
  ler('categories').then(cats => {
    const ativas = Object.entries(cats).filter(([, c]) => c && c.paused !== true).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
    $('catGrid').innerHTML = ativas.map(([id, c]) => {
      const foto = c.imagem || c.image ? img(c.imagem || c.image) : window.ImageHelper?.obterImagemCategoriaGrid?.(id) || '';
      return `<a href="catalogo/subcategorias.html?categoria=${encodeURIComponent(id)}">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span>${esc(c.name || c.nome || id)}</span></a>`;
    }).join('');
  }).catch(e => { console.error(e); $('categorias').hidden = true; });
  ler('promocoes').then(dados => {
    const ativas = Object.values(dados).filter(p => p && p.paused !== true && p.ativa !== false).slice(0, 6);
    $('promocoes').hidden = !ativas.length;
    $('promoGrid').innerHTML = ativas.map(p => {
      const link = seguro(p.link || '') || (p.categoria ? `catalogo/subcategorias.html?categoria=${encodeURIComponent(p.categoria)}` : 'catalogo/index.html');
      const foto = p.imagem || p.image;
      return `<a href="${esc(link)}">${foto ? `<img src="${esc(img(foto))}" alt="" loading="lazy">` : ''}<h3>${esc(p.titulo || 'Promoção')}</h3><p>${esc(p.precoPor || p.preco_por || p.preco || '')}</p></a>`;
    }).join('');
  }).catch(console.error);
})();
