(async () => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ler = async n => (await window.db.ref('abella/' + n).once('value')).val() || {};
  const img = u => window.resolverImagemFirebase(u);
  const PADRAO = 'https://raw.githubusercontent.com/abellajoiasim-maker/abella-joias-cdn/main/home/og-institucional.jpg';
  // só troca o fundo quando a imagem terminou de baixar; se falhar, usa a padrão
  const banner = url => {
    const foto = new Image();
    foto.onload = () => document.querySelector('.hero').style.setProperty('--hero-img', `url("${url}")`);
    foto.onerror = () => { if (url !== PADRAO) banner(PADRAO); };
    foto.src = url;
  };
  ler('settings').then(cfg => banner(cfg.bannerHeroUrl ? img(cfg.bannerHeroUrl) : PADRAO)).catch(() => banner(PADRAO));
  ler('categories').then(cats => {
    const ativas = Object.entries(cats).filter(([, c]) => c && c.paused !== true).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
    $('catGrid').innerHTML = ativas.map(([id, c]) => {
      const foto = c.imagem || c.image ? img(c.imagem || c.image) : window.ImageHelper?.obterImagemCategoriaGrid?.(id) || '';
      return `<a href="catalogo/subcategorias.html?categoria=${encodeURIComponent(id)}">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span>${esc(c.name || c.nome || id)}</span></a>`;
    }).join('');
  }).catch(e => { console.error(e); $('categorias').hidden = true; });
})();
