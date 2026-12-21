(async () => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ler = async n => (await window.db.ref('abella/' + n).once('value')).val() || {};
  const img = u => window.resolverImagemFirebase(u);
  const PADRAO = 'https://raw.githubusercontent.com/abellajoiasim-maker/abella-joias-cdn/main/home/og-institucional.jpg';
  // só troca o fundo quando a imagem já terminou de baixar; se ela falhar, usa a padrão
  const banner = url => {
    const foto = new Image();
    foto.onload = () => document.querySelector('.hero').style.setProperty('--hero-img', `url("${url}")`);
    foto.onerror = () => { if (url !== PADRAO) banner(PADRAO); };
    foto.src = url;
  };
  ler('settings').then(cfg => {
    const wa = String(cfg.whatsapp || '').replace(/\D/g, '');
    if (wa.length >= 12) document.querySelectorAll('.js-wa').forEach(a => a.href = 'https://wa.me/' + wa);
    if (/^https:\/\//.test(cfg.instagram || '')) document.querySelectorAll('.js-ig').forEach(a => a.href = cfg.instagram);
    banner(cfg.bannerHeroUrl ? img(cfg.bannerHeroUrl) : PADRAO);
    const logo = cfg.logoUrl || cfg.logo;
    if (logo) {
      const teste = new Image();
      teste.onload = () => {
        document.querySelectorAll('.brand-emblem').forEach(el => { el.textContent = ''; el.classList.add('com-logo'); el.append(teste.cloneNode()); });
        const icone = document.createElement('link'); icone.rel = 'icon'; icone.href = teste.src; document.head.append(icone);
      };
      teste.alt = ''; teste.src = img(logo);
    }
  }).catch(e => { console.error(e); banner(PADRAO); });
  ler('categories').then(cats => {
    const ativas = Object.entries(cats).filter(([, c]) => c && c.paused !== true).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
    $('catGrid').innerHTML = ativas.map(([id, c]) => {
      const foto = c.imagem || c.image ? img(c.imagem || c.image) : window.ImageHelper?.obterImagemCategoriaGrid?.(id) || '';
      return `<a href="catalogo/subcategorias.html?categoria=${encodeURIComponent(id)}">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span>${esc(c.name || c.nome || id)}</span></a>`;
    }).join('');
  }).catch(e => { console.error(e); $('categorias').hidden = true; });
})();
