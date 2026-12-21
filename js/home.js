(async () => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const norm = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const money = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const list = o => Object.entries(o || {}).filter(([, v]) => v).map(([id, v]) => ({ id, ...v }));
  const read = async n => (await window.db.ref('abella/' + n).once('value')).val() || {};
  let all = [], cat = '', limit = 24;
  const price = p => {
    const base = parseFloat(p.preco || p.price) || 0;
    const final = window.descontoService?.calcularPrecoComDesconto?.(p) ?? base;
    return { base, final: Number(final) || base };
  };
  function render() {
    const q = norm($('q').value), s = $('sort').value;
    const found = all.filter(p => (!cat || p.cat === cat) && norm(p.nome + ' ' + p.sku).includes(q));
    if (s) found.sort((a, b) => s === 'name' ? a.nome.localeCompare(b.nome, 'pt-BR') : (price(a).final - price(b).final) * (s === 'asc' ? 1 : -1));
    $('count').textContent = `${found.length} peças`;
    $('more').hidden = found.length <= limit;
    $('grid').innerHTML = found.slice(0, limit).map(p => {
      const v = price(p), img = p.imagem || p.image;
      return `<article class="product-card"><a href="catalogo/produtos.html?busca=${encodeURIComponent(p.sku)}">
        <div class="product-photo">${img ? `<img src="${esc(window.resolverImagemFirebase(img))}" alt="${esc(p.nome)}" loading="lazy">` : ''}</div>
        <span class="product-category">${esc(p.catName)}</span><h3 class="product-name">${esc(p.nome)}</h3>
        <p class="product-price">${v.final < v.base ? `<s>${money(v.base)}</s> ` : ''}${v.final ? money(v.final) : 'Sob consulta'}</p></a></article>`;
    }).join('') || 'Nenhuma peça encontrada.';
  }
  try {
    const [cfg, cats, prods] = await Promise.all([read('settings'), read('categories'), read('products')]);
    await window.ConfigService?.getSettings?.().catch(() => {});
    const active = list(cats).filter(c => c.paused !== true).sort((a, b) => (a.order || 0) - (b.order || 0));
    const names = Object.fromEntries(active.map(c => [c.id, c.name || c.nome || c.id]));
    all = list(prods).filter(p => p.ativo !== false && p.paused !== true && !(p.vitrine || p.isVitrine || p.showcase || p.tipo === 'vitrine')).map(p => {
      const c = p.categoriaId || p.categoria || p.category || '';
      return { ...p, nome: p.nome || p.name || 'Peça', sku: String(p.sku || p.codigo || p.id), cat: c, catName: names[c] || c };
    }).sort((a, b) => (b.destaque === true) - (a.destaque === true));
    $('cats').innerHTML = [['', 'Todos'], ...Object.entries(names)].map(([id, n]) => `<button type="button" class="category-btn${id ? '' : ' active'}" data-c="${esc(id)}">${esc(n)}</button>`).join('');
    if (cfg.slogan) $('slogan').textContent = cfg.slogan;
    const wa = String(cfg.whatsapp || '').replace(/\D/g, '');
    if (wa.length >= 12) document.querySelectorAll('.js-wa').forEach(a => a.href = 'https://wa.me/' + wa);
    if (/^https:\/\//.test(cfg.instagram || '')) document.querySelectorAll('.js-ig').forEach(a => a.href = cfg.instagram);
    const hero = cfg.bannerHeroUrl && window.resolverImagemFirebase(cfg.bannerHeroUrl);
    if (hero) document.querySelector('.hero').style.setProperty('--hero-img', `url("${hero}")`);
    render();
  } catch (e) {
    console.error(e);
    $('grid').innerHTML = 'Não foi possível carregar as peças. <a href="catalogo/">Abrir o catálogo</a>';
  }
  $('q').oninput = $('sort').onchange = () => { limit = 24; render(); };
  $('more').onclick = () => { limit += 24; render(); };
  $('cats').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    cat = b.dataset.c; limit = 24;
    $('cats').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); render();
  };
})();
