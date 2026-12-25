(() => {
  const CARRINHO = 'pma_v8_carrinho_itens', LISTA = 'abella:lista';
  const contar = () => { try { return JSON.parse(localStorage.getItem(CARRINHO) || '[]').reduce((t, i) => t + (parseInt(i.quantidade, 10) || 0), 0); } catch { return 0; } };
  const contador = () => document.querySelectorAll('#cart-count').forEach(e => { e.textContent = String(contar()); });
  contador(); addEventListener('storage', contador);
  // guarda a última lista de produtos para "Continuar comprando"
  const guardar = () => { if (/\/(produtos|subcategorias)\.html$/.test(location.pathname)) try { sessionStorage.setItem(LISTA, location.href); } catch {} };
  guardar(); addEventListener('pagehide', guardar);
  const ligar = () => {
    document.querySelectorAll('[data-ab-continuar]').forEach(a => { try { a.href = sessionStorage.getItem(LISTA) || 'index.html#categorias'; } catch {} });
    document.querySelectorAll('[data-ab-voltar]').forEach(a => a.addEventListener('click', e => {
      try { if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); } } catch {}
    }));
    const rapida = new URLSearchParams(location.search).get('modo') === 'rapida';
    const atual = rapida ? 'rapida' : /\/(index|subcategorias|produtos)\.html$|\/catalogo\/$/.test(location.pathname) ? 'completa' : '';
    document.querySelectorAll(`[data-modo="${atual}"]`).forEach(el => el.setAttribute('aria-current', 'page'));
  };
  const logo = cfg => {
    const url = cfg.logoUrl || cfg.logo; if (!url) return;
    const src = window.resolverImagemFirebase ? window.resolverImagemFirebase(url) : url;
    const img = new Image();
    img.onload = () => {
      const c = document.getElementById('abellaLogoImg'); if (!c) return;
      c.src = img.src; c.style.display = 'block'; const f = document.getElementById('abellaLogoFallback'); if (f) f.style.display = 'none';
      if (!document.querySelector('link[rel="icon"]')) document.head.insertAdjacentHTML('beforeend', `<link rel="icon" href="${img.src}">`);
    };
    img.src = src;
  };
  let t = 0;
  (function esperar() { if (window.db) return window.db.ref('abella/settings').once('value').then(s => logo(s.val() || {})).catch(() => {}); if (++t < 30) setTimeout(esperar, 100); })();
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ligar) : ligar();
})();
